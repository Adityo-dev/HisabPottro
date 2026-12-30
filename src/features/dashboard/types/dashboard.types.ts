import type { PaymentMethodCode } from '@/lib/constants/app';
import type { PaymentStatus } from '@/lib/types/common.types';

export interface CashAccountBalance {
  readonly method: PaymentMethodCode;
  readonly label: string;
  readonly balancePaisa: number;
}

export interface LowStockProductItem {
  readonly id: string;
  readonly name: string;
  readonly baseUnit: string;
  readonly currentStock: number;
  readonly minStock: number;
  readonly sellingPricePaisa: number;
}

export interface CustomerDueSummary {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly duePaisa: number;
}

export type TransactionKind = 'sale' | 'purchase' | 'expense' | 'payment';

export interface RecentTransactionItem {
  readonly id: string;
  readonly kind: TransactionKind;
  readonly title: string;
  readonly subtitle: string;
  readonly amountPaisa: number;
  readonly isInflow: boolean;
  readonly paymentMethod?: PaymentMethodCode;
  readonly paymentStatus?: PaymentStatus;
  readonly occurredAt: string;
}

export interface RecentActivityItem {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly occurredAt: string;
  readonly tone: 'positive' | 'negative' | 'neutral';
}

export interface DailyChartPoint {
  readonly dateKey: string;
  readonly label: string;
  readonly salesPaisa: number;
  readonly expensePaisa: number;
}

export interface DashboardSummary {
  readonly periodSalesPaisa: number;
  readonly periodSalesCount: number;
  readonly periodCollectedPaisa: number;
  readonly periodDueSalesPaisa: number;
  readonly periodPurchasesPaisa: number;
  readonly periodExpensesPaisa: number;
  readonly periodNetProfitPaisa: number;
  readonly totalCashPaisa: number;
  readonly cashAccounts: readonly CashAccountBalance[];
  readonly customerReceivablesPaisa: number;
  readonly supplierPayablesPaisa: number;
  readonly totalProductsCount: number;
  readonly lowStockCount: number;
  readonly outOfStockCount: number;
  readonly lowStockProducts: readonly LowStockProductItem[];
  readonly topCustomerDues: readonly CustomerDueSummary[];
  readonly chartPoints: readonly DailyChartPoint[];
  readonly recentTransactions: readonly RecentTransactionItem[];
  readonly recentActivity: readonly RecentActivityItem[];
}
