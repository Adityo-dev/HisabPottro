import { httpClient } from '@/lib/api/httpClient';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { getMonthShortBn, getWeekdayShortBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import type {
  PaymentMethodReportRow,
  ReportChartBucket,
  ReportsOverviewData,
} from '../types/reports.types';

interface BackendReportsOverviewDto {
  readonly preset: DashboardDatePreset;
  readonly salesTotalPaisa: number;
  readonly salesCount: number;
  readonly salesCollectedPaisa: number;
  readonly salesDuePaisa: number;
  readonly cogsPaisa: number;
  readonly grossProfitPaisa: number;
  readonly grossMarginPercent: number;
  readonly expensesTotalPaisa: number;
  readonly netProfitPaisa: number;
  readonly netMarginPercent: number;
  readonly purchasesTotalPaisa: number;
  readonly purchasesPaidPaisa: number;
  readonly purchasesDuePaisa: number;
  readonly purchasesCount: number;
  readonly chartSeries: readonly {
    readonly dateKey: string;
    readonly isoDate: string;
    readonly isToday: boolean;
    readonly salesPaisa: number;
    readonly expensePaisa: number;
  }[];
  readonly bestSellingProducts: ReportsOverviewData['bestSellingProducts'];
  readonly lowStockProducts: ReportsOverviewData['lowStockProducts'];
  readonly expenseCategories: ReportsOverviewData['expenseCategories'];
  readonly customerDues: ReportsOverviewData['customerDues'];
  readonly supplierPayables: ReportsOverviewData['supplierPayables'];
  readonly paymentMethods: readonly {
    readonly method: PaymentMethodCode;
    readonly totalInPaisa: number;
    readonly totalOutPaisa: number;
    readonly count: number;
  }[];
}

export const reportsRepository = {
  async getReportsOverview(
    _shopId: string,
    preset: DashboardDatePreset
  ): Promise<ReportsOverviewData> {
    const dto = await httpClient.get<BackendReportsOverviewDto>(
      '/api/v1/reports/overview',
      { query: { preset } }
    );

    const chartSeries: ReportChartBucket[] = dto.chartSeries.map((pt) => {
      const d = new Date(pt.isoDate);
      const label =
        preset === 'year'
          ? getMonthShortBn(d)
          : pt.isToday
            ? 'আজ'
            : preset === 'month'
              ? toBengaliDigits(d.getDate())
              : getWeekdayShortBn(d);

      return {
        label,
        salesPaisa: Math.round(pt.salesPaisa),
        expensePaisa: Math.round(pt.expensePaisa),
      };
    });

    const paymentMethods: PaymentMethodReportRow[] = dto.paymentMethods.map(
      (pm) => ({
        method: pm.method,
        label: PAYMENT_METHOD_LABELS[pm.method] ?? pm.method,
        totalInPaisa: Math.round(pm.totalInPaisa),
        totalOutPaisa: Math.round(pm.totalOutPaisa),
        count: Number(pm.count),
      })
    );

    return {
      preset: dto.preset ?? preset,
      salesTotalPaisa: Math.round(dto.salesTotalPaisa),
      salesCount: Number(dto.salesCount),
      salesCollectedPaisa: Math.round(dto.salesCollectedPaisa),
      salesDuePaisa: Math.round(dto.salesDuePaisa),
      cogsPaisa: Math.round(dto.cogsPaisa),
      grossProfitPaisa: Math.round(dto.grossProfitPaisa),
      grossMarginPercent: Number(dto.grossMarginPercent),
      expensesTotalPaisa: Math.round(dto.expensesTotalPaisa),
      netProfitPaisa: Math.round(dto.netProfitPaisa),
      netMarginPercent: Number(dto.netMarginPercent),
      purchasesTotalPaisa: Math.round(dto.purchasesTotalPaisa),
      purchasesPaidPaisa: Math.round(dto.purchasesPaidPaisa),
      purchasesDuePaisa: Math.round(dto.purchasesDuePaisa),
      purchasesCount: Number(dto.purchasesCount),
      chartSeries,
      bestSellingProducts: dto.bestSellingProducts,
      lowStockProducts: dto.lowStockProducts,
      expenseCategories: dto.expenseCategories,
      customerDues: dto.customerDues,
      supplierPayables: dto.supplierPayables,
      paymentMethods,
    };
  },
};
