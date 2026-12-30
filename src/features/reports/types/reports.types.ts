import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

export interface ReportChartBucket {
  readonly label: string;
  readonly salesPaisa: number;
  readonly expensePaisa: number;
}

export interface ProductPerformanceRow {
  readonly productId: string;
  readonly productName: string;
  readonly baseUnit: string;
  readonly soldBaseQty: number;
  readonly revenuePaisa: number;
  readonly costPaisa: number;
  readonly profitPaisa: number;
}

export interface LowStockReportRow {
  readonly productId: string;
  readonly productName: string;
  readonly baseUnit: string;
  readonly currentStock: number;
  readonly minStock: number;
  readonly reorderCostPaisa: number;
}

export interface ExpenseCategoryReportRow {
  readonly categoryId: string;
  readonly categoryName: string;
  readonly totalPaisa: number;
  readonly count: number;
}

export interface PartyBalanceReportRow {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly balancePaisa: number;
}

export interface PaymentMethodReportRow {
  readonly method: PaymentMethodCode;
  readonly label: string;
  readonly totalInPaisa: number;
  readonly totalOutPaisa: number;
  readonly count: number;
}

export interface ReportsOverviewData {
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
  readonly chartSeries: readonly ReportChartBucket[];
  readonly bestSellingProducts: readonly ProductPerformanceRow[];
  readonly lowStockProducts: readonly LowStockReportRow[];
  readonly expenseCategories: readonly ExpenseCategoryReportRow[];
  readonly customerDues: readonly PartyBalanceReportRow[];
  readonly supplierPayables: readonly PartyBalanceReportRow[];
  readonly paymentMethods: readonly PaymentMethodReportRow[];
}
