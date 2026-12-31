import { ApiClientError, httpClient } from '@/lib/api/httpClient';
import {
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import type { PaymentStatus } from '@/lib/types/common.types';
import { formatShortDateBn, getWeekdayShortBn } from '@/lib/utils/date';
import { formatQuantity } from '@/lib/utils/number';

import type {
  CashAccountBalance,
  CustomerDueSummary,
  DailyChartPoint,
  DashboardSummary,
  LowStockProductItem,
  RecentActivityItem,
  RecentTransactionItem,
} from '../types/dashboard.types';

interface BackendDashboardResponse {
  readonly periodSalesPaisa: number;
  readonly periodSalesCount?: number;
  readonly salesCount?: number;
  readonly periodCollectedPaisa: number;
  readonly periodDueSalesPaisa: number;
  readonly periodPurchasesPaisa: number;
  readonly periodExpensesPaisa: number;
  readonly periodNetProfitPaisa: number;
  readonly totalCashPaisa: number;
  readonly cashAccounts: Partial<Record<PaymentMethodCode, number>>;
  readonly customerReceivablesPaisa: number;
  readonly supplierPayablesPaisa: number;
  readonly totalProductsCount: number;
  readonly lowStockCount: number;
  readonly outOfStockCount: number;
  readonly lowStockProducts: readonly {
    readonly id: string;
    readonly name: string;
    readonly baseUnit: string;
    readonly currentStock: number;
    readonly minStock: number;
    readonly sellingPricePaisa?: number;
  }[];
  readonly topCustomerDues: readonly {
    readonly customerId: string;
    readonly name: string;
    readonly phone: string;
    readonly duePaisa: number;
  }[];
  readonly chartPoints: readonly {
    readonly dateKey: string;
    readonly label: string;
    readonly salesPaisa: number;
    readonly expensesPaisa: number;
  }[];
  readonly recentTransactions: readonly {
    readonly id: string;
    readonly type: 'sale' | 'purchase' | 'expense';
    readonly title: string;
    readonly subtitle: string;
    readonly amountPaisa: number;
    readonly status: string;
    readonly paymentMethod?: PaymentMethodCode;
    readonly occurredAt: string;
  }[];
  readonly recentActivity?: readonly {
    readonly id: string;
    readonly movementType: string;
    readonly quantityDelta: number;
    readonly productName: string;
    readonly baseUnit: string;
    readonly createdAt: string;
  }[];
}

const EMPTY_RESTRICTED_SUMMARY: DashboardSummary = {
  periodSalesPaisa: 0,
  periodSalesCount: 0,
  periodCollectedPaisa: 0,
  periodDueSalesPaisa: 0,
  periodPurchasesPaisa: 0,
  periodExpensesPaisa: 0,
  periodNetProfitPaisa: 0,
  totalCashPaisa: 0,
  cashAccounts: [],
  customerReceivablesPaisa: 0,
  supplierPayablesPaisa: 0,
  totalProductsCount: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
  lowStockProducts: [],
  topCustomerDues: [],
  chartPoints: [],
  recentTransactions: [],
  recentActivity: [],
};

export interface DashboardRepository {
  getSummary(
    shopId: string,
    datePreset: DashboardDatePreset
  ): Promise<DashboardSummary>;
}

export const dashboardRepository: DashboardRepository = {
  async getSummary(_shopId, datePreset) {
    try {
      const dto = await httpClient.get<BackendDashboardResponse>(
        '/api/v1/reports/dashboard',
        { query: { preset: datePreset } }
      );

      const rawAccounts = Object.entries(dto.cashAccounts ?? {})
        .filter(([, balance]) => (balance ?? 0) !== 0)
        .map(([method, balance]) => {
          const code = method as PaymentMethodCode;
          return {
            method: code,
            label: getPaymentMethodLabel(code),
            balancePaisa: Math.round(balance ?? 0),
          } satisfies CashAccountBalance;
        });

      const cashAccounts: CashAccountBalance[] =
        rawAccounts.length > 0
          ? rawAccounts
          : [
              {
                method: 'cash',
                label: getPaymentMethodLabel('cash'),
                balancePaisa: Math.round(dto.cashAccounts?.cash ?? 0),
              },
            ];

      const lowStockProducts: LowStockProductItem[] = (
        dto.lowStockProducts ?? []
      )
        .slice(0, 5)
        .map((item) => ({
          id: item.id,
          name: item.name,
          baseUnit: item.baseUnit,
          currentStock: Number(item.currentStock),
          minStock: Number(item.minStock),
          sellingPricePaisa: Math.round(item.sellingPricePaisa ?? 0),
        }));

      const topCustomerDues: CustomerDueSummary[] = (
        dto.topCustomerDues ?? []
      )
        .slice(0, 5)
        .map((item) => ({
          id: item.customerId,
          name: item.name,
          phone: item.phone,
          duePaisa: Math.round(item.duePaisa),
        }));

      const rawChart = dto.chartPoints ?? [];
      const chartPoints: DailyChartPoint[] = rawChart.map((pt, index) => ({
        dateKey: pt.dateKey,
        label:
          index === rawChart.length - 1
            ? biText('আজ', 'Today')
            : getWeekdayShortBn(`${pt.dateKey}T12:00:00.000Z`),
        salesPaisa: Math.round(pt.salesPaisa),
        expensePaisa: Math.round(pt.expensesPaisa),
      }));

      const recentTransactions: RecentTransactionItem[] = (
        dto.recentTransactions ?? []
      )
        .slice(0, 7)
        .map((tx) => {
          const shortDate = formatShortDateBn(tx.occurredAt);
          if (tx.type === 'sale') {
            return {
              id: tx.id,
              kind: 'sale',
              title: `${biText('বিক্রি', 'Sale')} · ${tx.subtitle}`,
              subtitle: `${tx.title} · ${shortDate}`,
              amountPaisa: Math.round(tx.amountPaisa),
              isInflow: true,
              paymentStatus: tx.status as PaymentStatus,
              occurredAt: tx.occurredAt,
            };
          }
          if (tx.type === 'purchase') {
            return {
              id: tx.id,
              kind: 'purchase',
              title: `${biText('ক্রয়', 'Purchase')} · ${tx.subtitle}`,
              subtitle: `${tx.title} · ${shortDate}`,
              amountPaisa: Math.round(tx.amountPaisa),
              isInflow: false,
              paymentStatus: tx.status as PaymentStatus,
              occurredAt: tx.occurredAt,
            };
          }
          const methodCode = (tx.paymentMethod ?? tx.status) as PaymentMethodCode;
          return {
            id: tx.id,
            kind: 'expense',
            title: `${biText('খরচ', 'Expense')} · ${tx.title}`,
            subtitle: `${getPaymentMethodLabel(methodCode)} · ${shortDate}`,
            amountPaisa: Math.round(tx.amountPaisa),
            isInflow: false,
            paymentMethod: methodCode,
            occurredAt: tx.occurredAt,
          };
        });

      const recentActivity: RecentActivityItem[] = (
        dto.recentActivity ?? []
      ).map((mv) => {
        const isPositive = mv.quantityDelta > 0;
        const qtyLabel = formatQuantity(Math.abs(mv.quantityDelta), mv.baseUnit);
        const actionLabel =
          mv.movementType === 'SALE'
            ? biText('বিক্রি আউট', 'Sale Out')
            : mv.movementType === 'PURCHASE'
              ? biText('ক্রয় স্টক ইন', 'Purchase Stock In')
              : biText('স্টক সমন্বয়', 'Stock Adjustment');
        return {
          id: mv.id,
          title: mv.productName,
          detail: `${actionLabel} (${isPositive ? '+' : '-'}${qtyLabel}) · ${formatShortDateBn(mv.createdAt)}`,
          occurredAt: mv.createdAt,
          tone: isPositive ? 'positive' : 'negative',
        };
      });

      return {
        periodSalesPaisa: Math.round(dto.periodSalesPaisa),
        periodSalesCount: Number(dto.periodSalesCount ?? dto.salesCount ?? 0),
        periodCollectedPaisa: Math.round(dto.periodCollectedPaisa),
        periodDueSalesPaisa: Math.round(dto.periodDueSalesPaisa),
        periodPurchasesPaisa: Math.round(dto.periodPurchasesPaisa),
        periodExpensesPaisa: Math.round(dto.periodExpensesPaisa),
        periodNetProfitPaisa: Math.round(dto.periodNetProfitPaisa),
        totalCashPaisa: Math.round(dto.totalCashPaisa),
        cashAccounts,
        customerReceivablesPaisa: Math.round(dto.customerReceivablesPaisa),
        supplierPayablesPaisa: Math.round(dto.supplierPayablesPaisa),
        totalProductsCount: Number(dto.totalProductsCount ?? 0),
        lowStockCount: Number(dto.lowStockCount ?? 0),
        outOfStockCount: Number(dto.outOfStockCount ?? 0),
        lowStockProducts,
        topCustomerDues,
        chartPoints,
        recentTransactions,
        recentActivity,
      };
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 403) {
        return EMPTY_RESTRICTED_SUMMARY;
      }
      throw error;
    }
  },
};
