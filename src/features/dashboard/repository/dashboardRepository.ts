import { subDays } from 'date-fns';

import {
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import type { PaymentStatus } from '@/lib/types/common.types';
import {
  calculateGrossProfitPaisa,
  calculateNetProfitPaisa,
} from '@/lib/utils/calculations/profit.calculation';
import {
  formatIsoDateKey,
  formatShortDateBn,
  getDateRange,
} from '@/lib/utils/date';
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

export interface DashboardRepository {
  getSummary(
    shopId: string,
    datePreset: DashboardDatePreset
  ): Promise<DashboardSummary>;
}

const BENGALI_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'] as const;

export const dashboardRepository: DashboardRepository = {
  async getSummary(shopId, datePreset) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const { startIso, endIso } = getDateRange(datePreset);

    const salesAgg = await db.getFirstAsync<{
      total_sales: number | null;
      total_collected: number | null;
      sales_count: number | null;
    }>(
      `SELECT
        COALESCE(SUM(grand_total_paisa), 0) as total_sales,
        COALESCE(SUM(paid_paisa), 0) as total_collected,
        COUNT(*) as sales_count
       FROM sales
       WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
         AND sold_at >= ? AND sold_at <= ?`,
      [shopId, startIso, endIso]
    );

    const cogsAgg = await db.getFirstAsync<{ total_cogs: number | null }>(
      `SELECT COALESCE(SUM(si.base_quantity * si.cost_price_paisa), 0) as total_cogs
       FROM sale_items si
       INNER JOIN sales s ON s.id = si.sale_id
       WHERE s.shop_id = ? AND s.deleted_at IS NULL AND si.deleted_at IS NULL
         AND s.status != 'void' AND s.sold_at >= ? AND s.sold_at <= ?`,
      [shopId, startIso, endIso]
    );

    const purchasesAgg = await db.getFirstAsync<{ total_purchases: number | null }>(
      `SELECT COALESCE(SUM(grand_total_paisa), 0) as total_purchases
       FROM purchases
       WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void'
         AND purchased_at >= ? AND purchased_at <= ?`,
      [shopId, startIso, endIso]
    );

    const expensesAgg = await db.getFirstAsync<{ total_expenses: number | null }>(
      `SELECT COALESCE(SUM(amount_paisa), 0) as total_expenses
       FROM expenses
       WHERE shop_id = ? AND deleted_at IS NULL
         AND spent_at >= ? AND spent_at <= ?`,
      [shopId, startIso, endIso]
    );

    const cashRows = await db.getAllAsync<{
      payment_method: string;
      balance_paisa: number | null;
    }>(
      `SELECT
        payment_method,
        COALESCE(SUM(CASE WHEN entry_type IN ('OPENING', 'CASH_IN') THEN amount_paisa ELSE -amount_paisa END), 0) as balance_paisa
       FROM cashbook_entries
       WHERE shop_id = ? AND deleted_at IS NULL
       GROUP BY payment_method`,
      [shopId]
    );

    const cashAccounts: CashAccountBalance[] = cashRows.map((row) => {
      const code = row.payment_method as PaymentMethodCode;
      return {
        method: code,
        label: getPaymentMethodLabel(code),
        balancePaisa: Math.round(row.balance_paisa ?? 0),
      };
    });
    const totalCashPaisa = cashAccounts.reduce(
      (sum, acc) => sum + acc.balancePaisa,
      0
    );

    const ledgerTotals = await db.getAllAsync<{
      party_type: string;
      net_paisa: number | null;
    }>(
      `SELECT
        party_type,
        COALESCE(SUM(CASE WHEN party_type = 'customer' THEN debit_paisa - credit_paisa ELSE credit_paisa - debit_paisa END), 0) as net_paisa
       FROM ledger_entries
       WHERE shop_id = ? AND deleted_at IS NULL
       GROUP BY party_type`,
      [shopId]
    );

    const customerReceivablesPaisa = Math.max(
      0,
      Math.round(
        ledgerTotals.find((r) => r.party_type === 'customer')?.net_paisa ?? 0
      )
    );
    const supplierPayablesPaisa = Math.max(
      0,
      Math.round(
        ledgerTotals.find((r) => r.party_type === 'supplier')?.net_paisa ?? 0
      )
    );

    const productStockRows = await db.getAllAsync<{
      id: string;
      name: string;
      base_unit: string;
      min_stock: number;
      selling_price_paisa: number;
      current_stock: number | null;
    }>(
      `SELECT
        p.id,
        p.name,
        p.base_unit,
        p.min_stock,
        p.selling_price_paisa,
        COALESCE(SUM(sm.quantity_delta), 0) as current_stock
       FROM products p
       LEFT JOIN stock_movements sm ON sm.product_id = p.id AND sm.deleted_at IS NULL
       WHERE p.shop_id = ? AND p.deleted_at IS NULL AND p.status = 'active'
       GROUP BY p.id
       ORDER BY current_stock ASC, p.name ASC`,
      [shopId]
    );

    const lowStockProducts: LowStockProductItem[] = [];
    let outOfStockCount = 0;

    for (const row of productStockRows) {
      const currentStock = Number(row.current_stock ?? 0);
      if (currentStock <= 0) {
        outOfStockCount += 1;
      }
      if (currentStock <= row.min_stock) {
        lowStockProducts.push({
          id: row.id,
          name: row.name,
          baseUnit: row.base_unit,
          currentStock,
          minStock: row.min_stock,
          sellingPricePaisa: row.selling_price_paisa,
        });
      }
    }

    const dueCustomerRows = await db.getAllAsync<{
      id: string;
      name: string;
      phone: string;
      due_paisa: number | null;
    }>(
      `SELECT
        c.id,
        c.name,
        c.phone,
        COALESCE(SUM(le.debit_paisa - le.credit_paisa), 0) as due_paisa
       FROM customers c
       INNER JOIN ledger_entries le ON le.party_id = c.id AND le.party_type = 'customer' AND le.deleted_at IS NULL
       WHERE c.shop_id = ? AND c.deleted_at IS NULL
       GROUP BY c.id
       HAVING due_paisa > 0
       ORDER BY due_paisa DESC
       LIMIT 5`,
      [shopId]
    );

    const topCustomerDues: CustomerDueSummary[] = dueCustomerRows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      duePaisa: Math.round(row.due_paisa ?? 0),
    }));

    // 7-day sales & expense chart points
    const now = new Date();
    const chartWindowStart = subDays(now, 6).toISOString();
    const recentSalesRows = await db.getAllAsync<{
      sold_at: string;
      grand_total_paisa: number;
    }>(
      `SELECT sold_at, grand_total_paisa FROM sales
       WHERE shop_id = ? AND deleted_at IS NULL AND status != 'void' AND sold_at >= ?`,
      [shopId, chartWindowStart]
    );
    const recentExpenseRows = await db.getAllAsync<{
      spent_at: string;
      amount_paisa: number;
    }>(
      `SELECT spent_at, amount_paisa FROM expenses
       WHERE shop_id = ? AND deleted_at IS NULL AND spent_at >= ?`,
      [shopId, chartWindowStart]
    );

    const salesByDay = new Map<string, number>();
    for (const s of recentSalesRows) {
      const key = formatIsoDateKey(s.sold_at);
      salesByDay.set(key, (salesByDay.get(key) ?? 0) + s.grand_total_paisa);
    }
    const expensesByDay = new Map<string, number>();
    for (const e of recentExpenseRows) {
      const key = formatIsoDateKey(e.spent_at);
      expensesByDay.set(key, (expensesByDay.get(key) ?? 0) + e.amount_paisa);
    }

    const chartPoints: DailyChartPoint[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = subDays(now, offset);
      const key = formatIsoDateKey(day);
      const label = offset === 0 ? 'আজ' : (BENGALI_WEEKDAYS[day.getDay()] ?? '');
      chartPoints.push({
        dateKey: key,
        label,
        salesPaisa: salesByDay.get(key) ?? 0,
        expensePaisa: expensesByDay.get(key) ?? 0,
      });
    }

    // Recent transactions across sales, purchases, expenses, payments
    const recentSales = await db.getAllAsync<{
      id: string;
      invoice_no: string;
      grand_total_paisa: number;
      payment_status: string;
      sold_at: string;
      customer_name: string | null;
    }>(
      `SELECT s.id, s.invoice_no, s.grand_total_paisa, s.payment_status, s.sold_at, c.name as customer_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.shop_id = ? AND s.deleted_at IS NULL
       ORDER BY s.sold_at DESC
       LIMIT 5`,
      [shopId]
    );

    const recentPurchases = await db.getAllAsync<{
      id: string;
      invoice_no: string;
      grand_total_paisa: number;
      payment_status: string;
      purchased_at: string;
      supplier_name: string;
    }>(
      `SELECT p.id, p.invoice_no, p.grand_total_paisa, p.payment_status, p.purchased_at, sup.name as supplier_name
       FROM purchases p
       INNER JOIN suppliers sup ON sup.id = p.supplier_id
       WHERE p.shop_id = ? AND p.deleted_at IS NULL
       ORDER BY p.purchased_at DESC
       LIMIT 3`,
      [shopId]
    );

    const recentExpenses = await db.getAllAsync<{
      id: string;
      title: string;
      amount_paisa: number;
      payment_method: string;
      spent_at: string;
    }>(
      `SELECT id, title, amount_paisa, payment_method, spent_at
       FROM expenses
       WHERE shop_id = ? AND deleted_at IS NULL
       ORDER BY spent_at DESC
       LIMIT 3`,
      [shopId]
    );

    const transactions: RecentTransactionItem[] = [
      ...recentSales.map((s) => ({
        id: s.id,
        kind: 'sale' as const,
        title: s.customer_name
          ? `${biText('বিক্রি', 'Sale')} · ${s.customer_name}`
          : biText('নগদ বিক্রি', 'Cash Sale'),
        subtitle: `${s.invoice_no} · ${formatShortDateBn(s.sold_at)}`,
        amountPaisa: s.grand_total_paisa,
        isInflow: true,
        paymentStatus: s.payment_status as PaymentStatus,
        occurredAt: s.sold_at,
      })),
      ...recentPurchases.map((p) => ({
        id: p.id,
        kind: 'purchase' as const,
        title: `${biText('ক্রয়', 'Purchase')} · ${p.supplier_name}`,
        subtitle: `${p.invoice_no} · ${formatShortDateBn(p.purchased_at)}`,
        amountPaisa: p.grand_total_paisa,
        isInflow: false,
        paymentStatus: p.payment_status as PaymentStatus,
        occurredAt: p.purchased_at,
      })),
      ...recentExpenses.map((e) => ({
        id: e.id,
        kind: 'expense' as const,
        title: `${biText('খরচ', 'Expense')} · ${e.title}`,
        subtitle: `${getPaymentMethodLabel(
          e.payment_method as PaymentMethodCode
        )} · ${formatShortDateBn(e.spent_at)}`,
        amountPaisa: e.amount_paisa,
        isInflow: false,
        paymentMethod: e.payment_method as PaymentMethodCode,
        occurredAt: e.spent_at,
      })),
    ]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      .slice(0, 7);

    // Recent stock movements / activity feed
    const movementRows = await db.getAllAsync<{
      id: string;
      movement_type: string;
      quantity_delta: number;
      note: string | null;
      created_at: string;
      product_name: string;
      base_unit: string;
    }>(
      `SELECT sm.id, sm.movement_type, sm.quantity_delta, sm.note, sm.created_at, p.name as product_name, p.base_unit
       FROM stock_movements sm
       INNER JOIN products p ON p.id = sm.product_id
       WHERE sm.shop_id = ? AND sm.deleted_at IS NULL
       ORDER BY sm.created_at DESC
       LIMIT 5`,
      [shopId]
    );

    const recentActivity: RecentActivityItem[] = movementRows.map((mv) => {
      const isPositive = mv.quantity_delta > 0;
      const qtyLabel = formatQuantity(Math.abs(mv.quantity_delta), mv.base_unit);
      const actionLabel =
        mv.movement_type === 'SALE'
          ? biText('বিক্রি আউট', 'Sale Out')
          : mv.movement_type === 'PURCHASE'
            ? biText('ক্রয় স্টক ইন', 'Purchase Stock In')
            : biText('স্টক সমন্বয়', 'Stock Adjustment');
      return {
        id: mv.id,
        title: mv.product_name,
        detail: `${actionLabel} (${isPositive ? '+' : '-'}${qtyLabel}) · ${formatShortDateBn(mv.created_at)}`,
        occurredAt: mv.created_at,
        tone: isPositive ? 'positive' : 'negative',
      };
    });

    const periodSalesPaisa = Math.round(salesAgg?.total_sales ?? 0);
    const periodCollectedPaisa = Math.round(salesAgg?.total_collected ?? 0);
    const periodDueSalesPaisa = Math.max(0, periodSalesPaisa - periodCollectedPaisa);
    const periodSalesCount = Math.round(salesAgg?.sales_count ?? 0);
    const periodPurchasesPaisa = Math.round(purchasesAgg?.total_purchases ?? 0);
    const periodExpensesPaisa = Math.round(expensesAgg?.total_expenses ?? 0);
    const totalCogsPaisa = Math.round(cogsAgg?.total_cogs ?? 0);
    const grossProfitPaisa = calculateGrossProfitPaisa(
      periodSalesPaisa,
      totalCogsPaisa
    );
    const periodNetProfitPaisa = calculateNetProfitPaisa(
      grossProfitPaisa,
      periodExpensesPaisa
    );

    return {
      periodSalesPaisa,
      periodSalesCount,
      periodCollectedPaisa,
      periodDueSalesPaisa,
      periodPurchasesPaisa,
      periodExpensesPaisa,
      periodNetProfitPaisa,
      totalCashPaisa,
      cashAccounts,
      customerReceivablesPaisa,
      supplierPayablesPaisa,
      totalProductsCount: productStockRows.length,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      lowStockProducts: lowStockProducts.slice(0, 5),
      topCustomerDues,
      chartPoints,
      recentTransactions: transactions,
      recentActivity,
    };
  },
};
