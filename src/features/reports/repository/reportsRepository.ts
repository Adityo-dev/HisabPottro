import { startOfMonth, subDays, subMonths } from 'date-fns';

import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import {
  calculateGrossProfitPaisa,
  calculateNetProfitPaisa,
  calculateProfitMarginPercent,
} from '@/lib/utils/calculations/profit.calculation';
import {
  formatIsoDateKey,
  getDateRange,
  getMonthShortBn,
  getWeekdayShortBn,
} from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import type {
  ExpenseCategoryReportRow,
  LowStockReportRow,
  PartyBalanceReportRow,
  PaymentMethodReportRow,
  ProductPerformanceRow,
  ReportChartBucket,
  ReportsOverviewData,
} from '../types/reports.types';

const METHOD_LIST: readonly PaymentMethodCode[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'card',
  'other',
];

export const reportsRepository = {
  async getReportsOverview(
    shopId: string,
    preset: DashboardDatePreset
  ): Promise<ReportsOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const now = new Date();
    const { startIso, endIso } = getDateRange(preset, now);

    const salesAgg = await db.getFirstAsync<{
      total_sales: number | null;
      total_paid: number | null;
      sales_count: number | null;
    }>(
      `SELECT COALESCE(SUM(grand_total_paisa), 0) AS total_sales,
              COALESCE(SUM(paid_paisa), 0) AS total_paid,
              COUNT(*) AS sales_count
       FROM sales
       WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
         AND sold_at >= ? AND sold_at <= ?`,
      [shopId, startIso, endIso]
    );

    const cogsAgg = await db.getFirstAsync<{ total_cogs: number | null }>(
      `SELECT COALESCE(SUM(si.base_quantity * si.cost_price_paisa), 0) AS total_cogs
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE s.shop_id = ? AND s.deleted_at IS NULL AND si.deleted_at IS NULL
         AND s.status != 'void' AND s.sold_at >= ? AND s.sold_at <= ?`,
      [shopId, startIso, endIso]
    );

    const purchasesAgg = await db.getFirstAsync<{
      total_purchases: number | null;
      total_paid: number | null;
      purchase_count: number | null;
    }>(
      `SELECT COALESCE(SUM(grand_total_paisa), 0) AS total_purchases,
              COALESCE(SUM(paid_paisa), 0) AS total_paid,
              COUNT(*) AS purchase_count
       FROM purchases
       WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
         AND purchased_at >= ? AND purchased_at <= ?`,
      [shopId, startIso, endIso]
    );

    const expensesAgg = await db.getFirstAsync<{ total_expenses: number | null }>(
      `SELECT COALESCE(SUM(amount_paisa), 0) AS total_expenses
       FROM expenses
       WHERE shop_id = ? AND deleted_at IS NULL
         AND spent_at >= ? AND spent_at <= ?`,
      [shopId, startIso, endIso]
    );

    const salesTotalPaisa = Math.round(salesAgg?.total_sales ?? 0);
    const salesCollectedPaisa = Math.min(
      salesTotalPaisa,
      Math.round(salesAgg?.total_paid ?? 0)
    );
    const salesDuePaisa = Math.max(0, salesTotalPaisa - salesCollectedPaisa);
    const salesCount = Number(salesAgg?.sales_count ?? 0);
    const cogsPaisa = Math.round(cogsAgg?.total_cogs ?? 0);
    const expensesTotalPaisa = Math.round(expensesAgg?.total_expenses ?? 0);

    const grossProfitPaisa = calculateGrossProfitPaisa(salesTotalPaisa, cogsPaisa);
    const netProfitPaisa = calculateNetProfitPaisa(
      grossProfitPaisa,
      expensesTotalPaisa
    );
    const grossMarginPercent = calculateProfitMarginPercent(
      grossProfitPaisa,
      salesTotalPaisa
    );
    const netMarginPercent = calculateProfitMarginPercent(
      netProfitPaisa,
      salesTotalPaisa
    );

    const purchasesTotalPaisa = Math.round(purchasesAgg?.total_purchases ?? 0);
    const purchasesPaidPaisa = Math.min(
      purchasesTotalPaisa,
      Math.round(purchasesAgg?.total_paid ?? 0)
    );
    const purchasesDuePaisa = Math.max(
      0,
      purchasesTotalPaisa - purchasesPaidPaisa
    );
    const purchasesCount = Number(purchasesAgg?.purchase_count ?? 0);

    // Chart points adapted to selected preset
    const chartSeries: ReportChartBucket[] = [];
    if (preset === 'year') {
      for (let offset = 5; offset >= 0; offset -= 1) {
        const monthDate = startOfMonth(subMonths(now, offset));
        const nextMonthDate = startOfMonth(subMonths(now, offset - 1));
        const mStart = monthDate.toISOString();
        const mEnd = nextMonthDate.toISOString();
        const sRow = await db.getFirstAsync<{ total: number | null }>(
          `SELECT COALESCE(SUM(grand_total_paisa), 0) AS total
           FROM sales
           WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
             AND sold_at >= ? AND sold_at < ?`,
          [shopId, mStart, mEnd]
        );
        const eRow = await db.getFirstAsync<{ total: number | null }>(
          `SELECT COALESCE(SUM(amount_paisa), 0) AS total
           FROM expenses
           WHERE shop_id = ? AND deleted_at IS NULL
             AND spent_at >= ? AND spent_at < ?`,
          [shopId, mStart, mEnd]
        );
        chartSeries.push({
          label: getMonthShortBn(monthDate),
          salesPaisa: Math.round(sRow?.total ?? 0),
          expensePaisa: Math.round(eRow?.total ?? 0),
        });
      }
    } else {
      const days = preset === 'month' ? 10 : 7;
      for (let offset = days - 1; offset >= 0; offset -= 1) {
        const target = subDays(now, offset);
        const dayKey = formatIsoDateKey(target);
        const sRow = await db.getFirstAsync<{ total: number | null }>(
          `SELECT COALESCE(SUM(grand_total_paisa), 0) AS total
           FROM sales
           WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
             AND substr(sold_at, 1, 10) = ?`,
          [shopId, dayKey]
        );
        const eRow = await db.getFirstAsync<{ total: number | null }>(
          `SELECT COALESCE(SUM(amount_paisa), 0) AS total
           FROM expenses
           WHERE shop_id = ? AND deleted_at IS NULL
             AND substr(spent_at, 1, 10) = ?`,
          [shopId, dayKey]
        );
        chartSeries.push({
          label:
            offset === 0
              ? 'আজ'
              : preset === 'month'
                ? toBengaliDigits(target.getDate())
                : getWeekdayShortBn(target),
          salesPaisa: Math.round(sRow?.total ?? 0),
          expensePaisa: Math.round(eRow?.total ?? 0),
        });
      }
    }

    const bestSellingRows = await db.getAllAsync<{
      product_id: string;
      product_name: string;
      base_unit: string;
      sold_qty: number | null;
      revenue_paisa: number | null;
      cost_paisa: number | null;
    }>(
      `SELECT si.product_id,
              p.name AS product_name,
              p.base_unit,
              COALESCE(SUM(si.base_quantity), 0) AS sold_qty,
              COALESCE(SUM(si.net_total_paisa), 0) AS revenue_paisa,
              COALESCE(SUM(si.base_quantity * si.cost_price_paisa), 0) AS cost_paisa
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
       WHERE s.shop_id = ? AND s.deleted_at IS NULL AND si.deleted_at IS NULL
         AND s.status != 'void' AND s.sold_at >= ? AND s.sold_at <= ?
       GROUP BY si.product_id
       ORDER BY revenue_paisa DESC
       LIMIT 15`,
      [shopId, startIso, endIso]
    );

    const bestSellingProducts: ProductPerformanceRow[] = bestSellingRows.map(
      (r) => {
        const rev = Math.round(r.revenue_paisa ?? 0);
        const cost = Math.round(r.cost_paisa ?? 0);
        return {
          productId: r.product_id,
          productName: r.product_name,
          baseUnit: r.base_unit,
          soldBaseQty: Number(r.sold_qty ?? 0),
          revenuePaisa: rev,
          costPaisa: cost,
          profitPaisa: rev - cost,
        };
      }
    );

    const lowStockRows = await db.getAllAsync<{
      id: string;
      name: string;
      base_unit: string;
      min_stock: number;
      purchase_price_paisa: number;
      current_stock: number | null;
    }>(
      `SELECT p.id, p.name, p.base_unit, p.min_stock, p.purchase_price_paisa,
              COALESCE(SUM(sm.quantity_delta), 0) AS current_stock
       FROM products p
       LEFT JOIN stock_movements sm ON sm.product_id = p.id AND sm.deleted_at IS NULL
       WHERE p.shop_id = ? AND p.deleted_at IS NULL AND p.status = 'active'
       GROUP BY p.id
       HAVING current_stock <= p.min_stock
       ORDER BY current_stock ASC
       LIMIT 20`,
      [shopId]
    );

    const lowStockProducts: LowStockReportRow[] = lowStockRows.map((r) => {
      const current = Number(r.current_stock ?? 0);
      const deficit = Math.max(1, r.min_stock - current);
      return {
        productId: r.id,
        productName: r.name,
        baseUnit: r.base_unit,
        currentStock: current,
        minStock: Number(r.min_stock),
        reorderCostPaisa: Math.round(deficit * r.purchase_price_paisa),
      };
    });

    const expCatRows = await db.getAllAsync<{
      id: string;
      name: string;
      total_amount: number | null;
      tx_count: number | null;
    }>(
      `SELECT ec.id, ec.name,
              COALESCE(SUM(CASE WHEN e.id IS NOT NULL THEN e.amount_paisa ELSE 0 END), 0) AS total_amount,
              COUNT(e.id) AS tx_count
       FROM expense_categories ec
       LEFT JOIN expenses e
         ON e.category_id = ec.id
        AND e.deleted_at IS NULL
        AND e.spent_at >= ?
        AND e.spent_at <= ?
       WHERE ec.shop_id = ? AND ec.deleted_at IS NULL
       GROUP BY ec.id
       HAVING total_amount > 0
       ORDER BY total_amount DESC`,
      [startIso, endIso, shopId]
    );

    const expenseCategories: ExpenseCategoryReportRow[] = expCatRows.map((r) => ({
      categoryId: r.id,
      categoryName: r.name,
      totalPaisa: Math.round(r.total_amount ?? 0),
      count: Number(r.tx_count ?? 0),
    }));

    const dueCustomerRows = await db.getAllAsync<{
      id: string;
      name: string;
      phone: string;
      due_paisa: number | null;
    }>(
      `SELECT c.id, c.name, c.phone,
              COALESCE(SUM(le.debit_paisa - le.credit_paisa), 0) AS due_paisa
       FROM customers c
       LEFT JOIN ledger_entries le
         ON le.party_type = 'customer' AND le.party_id = c.id AND le.deleted_at IS NULL
       WHERE c.shop_id = ? AND c.deleted_at IS NULL
       GROUP BY c.id
       HAVING due_paisa > 0
       ORDER BY due_paisa DESC
       LIMIT 20`,
      [shopId]
    );

    const customerDues: PartyBalanceReportRow[] = dueCustomerRows.map((r) => ({
      id: r.id,
      name: r.name,
      subtitle: r.phone,
      balancePaisa: Math.round(r.due_paisa ?? 0),
    }));

    const payableSupplierRows = await db.getAllAsync<{
      id: string;
      name: string;
      company_name: string;
      payable_paisa: number | null;
    }>(
      `SELECT sp.id, sp.name, sp.company_name,
              COALESCE(SUM(le.credit_paisa - le.debit_paisa), 0) AS payable_paisa
       FROM suppliers sp
       LEFT JOIN ledger_entries le
         ON le.party_type = 'supplier' AND le.party_id = sp.id AND le.deleted_at IS NULL
       WHERE sp.shop_id = ? AND sp.deleted_at IS NULL
       GROUP BY sp.id
       HAVING payable_paisa > 0
       ORDER BY payable_paisa DESC
       LIMIT 20`,
      [shopId]
    );

    const supplierPayables: PartyBalanceReportRow[] = payableSupplierRows.map(
      (r) => ({
        id: r.id,
        name: r.company_name,
        subtitle: r.name,
        balancePaisa: Math.round(r.payable_paisa ?? 0),
      })
    );

    const paymentRows = await db.getAllAsync<{
      method: string;
      total_in: number | null;
      total_out: number | null;
      tx_count: number | null;
    }>(
      `SELECT method,
              COALESCE(SUM(CASE WHEN direction = 'in' THEN amount_paisa ELSE 0 END), 0) AS total_in,
              COALESCE(SUM(CASE WHEN direction = 'out' THEN amount_paisa ELSE 0 END), 0) AS total_out,
              COUNT(*) AS tx_count
       FROM payments
       WHERE shop_id = ? AND deleted_at IS NULL AND paid_at >= ? AND paid_at <= ?
       GROUP BY method`,
      [shopId, startIso, endIso]
    );

    const pmMap = new Map(paymentRows.map((r) => [r.method, r]));
    const paymentMethods: PaymentMethodReportRow[] = METHOD_LIST.map((code) => {
      const found = pmMap.get(code);
      return {
        method: code,
        label: PAYMENT_METHOD_LABELS[code],
        totalInPaisa: Math.round(found?.total_in ?? 0),
        totalOutPaisa: Math.round(found?.total_out ?? 0),
        count: Number(found?.tx_count ?? 0),
      };
    }).filter((row) => row.count > 0);

    return {
      preset,
      salesTotalPaisa,
      salesCount,
      salesCollectedPaisa,
      salesDuePaisa,
      cogsPaisa,
      grossProfitPaisa,
      grossMarginPercent,
      expensesTotalPaisa,
      netProfitPaisa,
      netMarginPercent,
      purchasesTotalPaisa,
      purchasesPaidPaisa,
      purchasesDuePaisa,
      purchasesCount,
      chartSeries,
      bestSellingProducts,
      lowStockProducts,
      expenseCategories,
      customerDues,
      supplierPayables,
      paymentMethods,
    };
  },
};
