import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { getDateRange } from '@/lib/utils/date';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  ExpenseCategoryItem,
  ExpenseItem,
  ExpensesOverviewData,
  SaveExpenseInput,
} from '../types/expense.types';

interface CategorySqlRow {
  id: string;
  shop_id: string;
  name: string;
  total_amount: number | null;
  expense_count: number | null;
}

interface ExpenseSqlRow {
  id: string;
  shop_id: string;
  category_id: string;
  category_name: string | null;
  title: string;
  amount_paisa: number;
  payment_method: string;
  note: string | null;
  spent_at: string;
}

export const expenseRepository = {
  async getExpenseCategories(
    shopId: string,
    preset?: DashboardDatePreset
  ): Promise<readonly ExpenseCategoryItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const range = preset ? getDateRange(preset) : null;

    const rows = range
      ? await db.getAllAsync<CategorySqlRow>(
          `SELECT ec.id, ec.shop_id, ec.name,
                  COALESCE(SUM(CASE WHEN e.id IS NOT NULL THEN e.amount_paisa ELSE 0 END), 0) AS total_amount,
                  COUNT(e.id) AS expense_count
           FROM expense_categories ec
           LEFT JOIN expenses e
             ON e.category_id = ec.id
            AND e.deleted_at IS NULL
            AND e.spent_at >= ?
            AND e.spent_at <= ?
           WHERE ec.shop_id = ? AND ec.deleted_at IS NULL
           GROUP BY ec.id
           ORDER BY total_amount DESC, ec.name ASC`,
          [range.startIso, range.endIso, shopId]
        )
      : await db.getAllAsync<CategorySqlRow>(
          `SELECT ec.id, ec.shop_id, ec.name,
                  COALESCE(SUM(CASE WHEN e.id IS NOT NULL THEN e.amount_paisa ELSE 0 END), 0) AS total_amount,
                  COUNT(e.id) AS expense_count
           FROM expense_categories ec
           LEFT JOIN expenses e
             ON e.category_id = ec.id
            AND e.deleted_at IS NULL
           WHERE ec.shop_id = ? AND ec.deleted_at IS NULL
           GROUP BY ec.id
           ORDER BY total_amount DESC, ec.name ASC`,
          [shopId]
        );

    return rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id,
      name: r.name,
      totalAmountPaisa: Math.round(r.total_amount ?? 0),
      expenseCount: Number(r.expense_count ?? 0),
    }));
  },

  async createCategory(shopId: string, name: string): Promise<string> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    await db.runAsync(
      `INSERT INTO expense_categories (id, shop_id, name, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, NULL)`,
      [id, shopId, name.trim(), ts, ts]
    );
    return id;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    const db = await getDatabase();
    const usage = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) AS count FROM expenses WHERE category_id = ? AND deleted_at IS NULL`,
      [categoryId]
    );
    if ((usage?.count ?? 0) > 0) {
      throw new Error(
        biText(
          'এই খাতে খরচের হিসাব রয়েছে, তাই মুছা যাবে না',
          'Cannot delete category while expenses exist in it'
        )
      );
    }
    await db.runAsync(
      `UPDATE expense_categories SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [nowIso(), nowIso(), categoryId]
    );
  },

  async getExpensesOverview(
    shopId: string,
    params?: {
      preset?: DashboardDatePreset;
      categoryId?: string | null;
      search?: string;
    }
  ): Promise<ExpensesOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const preset = params?.preset ?? 'month';
    const range = getDateRange(preset);

    const categories = await this.getExpenseCategories(shopId, preset);

    const rows = await db.getAllAsync<ExpenseSqlRow>(
      `SELECT e.id, e.shop_id, e.category_id, ec.name AS category_name,
              e.title, e.amount_paisa, e.payment_method, e.note, e.spent_at
       FROM expenses e
       LEFT JOIN expense_categories ec ON ec.id = e.category_id
       WHERE e.shop_id = ?
         AND e.deleted_at IS NULL
         AND e.spent_at >= ?
         AND e.spent_at <= ?
       ORDER BY e.spent_at DESC`,
      [shopId, range.startIso, range.endIso]
    );

    const allInPeriod: ExpenseItem[] = rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id,
      categoryId: r.category_id,
      categoryName: r.category_name ?? 'অন্যান্য খরচ',
      title: r.title,
      amountPaisa: Math.round(r.amount_paisa),
      paymentMethod: r.payment_method as PaymentMethodCode,
      note: r.note,
      spentAt: r.spent_at,
    }));

    const totalAmountPaisa = allInPeriod.reduce(
      (sum, item) => sum + item.amountPaisa,
      0
    );

    const topCategory =
      categories.find((cat) => cat.totalAmountPaisa > 0) ?? null;

    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();
    const filtered = allInPeriod.filter((item) => {
      if (params?.categoryId && item.categoryId !== params.categoryId) {
        return false;
      }
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query) ||
        (item.note?.toLowerCase().includes(query) ?? false)
      );
    });

    return {
      preset,
      totalAmountPaisa,
      expenseCount: allInPeriod.length,
      topCategoryName: topCategory?.name ?? null,
      topCategoryAmountPaisa: topCategory?.totalAmountPaisa ?? 0,
      categories,
      items: filtered,
    };
  },

  async createExpense(
    shopId: string,
    userId: string,
    input: SaveExpenseInput
  ): Promise<string> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    const spentAt = input.spentAt ?? ts;
    const amount = Math.round(input.amountPaisa);

    if (amount <= 0) {
      throw new Error(
        biText(
          'খরচের পরিমাণ ০-এর বেশি হতে হবে',
          'Expense amount must be greater than 0'
        )
      );
    }

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO expenses
          (id, shop_id, category_id, title, amount_paisa, payment_method, note, spent_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          id,
          shopId,
          input.categoryId,
          input.title.trim(),
          amount,
          input.paymentMethod,
          input.note?.trim() || null,
          spentAt,
          userId,
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO cashbook_entries
          (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
           reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'CASH_OUT', ?, ?, 'দোকানের খরচ', 'expense', ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          input.paymentMethod,
          amount,
          id,
          input.title.trim(),
          spentAt,
          userId,
          ts,
          ts,
        ]
      );
    });

    return id;
  },

  async updateExpense(
    expenseId: string,
    input: SaveExpenseInput
  ): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();
    const amount = Math.round(input.amountPaisa);

    if (amount <= 0) {
      throw new Error(
        biText(
          'খরচের পরিমাণ ০-এর বেশি হতে হবে',
          'Expense amount must be greater than 0'
        )
      );
    }

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE expenses
         SET category_id = ?, title = ?, amount_paisa = ?, payment_method = ?, note = ?, updated_at = ?
         WHERE id = ? AND deleted_at IS NULL`,
        [
          input.categoryId,
          input.title.trim(),
          amount,
          input.paymentMethod,
          input.note?.trim() || null,
          ts,
          expenseId,
        ]
      );

      await db.runAsync(
        `UPDATE cashbook_entries
         SET payment_method = ?, amount_paisa = ?, note = ?, updated_at = ?
         WHERE reference_type = 'expense' AND reference_id = ? AND deleted_at IS NULL`,
        [input.paymentMethod, amount, input.title.trim(), ts, expenseId]
      );
    });
  },

  async deleteExpense(expenseId: string): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE expenses SET deleted_at = ?, updated_at = ? WHERE id = ?`,
        [ts, ts, expenseId]
      );
      await db.runAsync(
        `UPDATE cashbook_entries SET deleted_at = ?, updated_at = ?
         WHERE reference_type = 'expense' AND reference_id = ?`,
        [ts, ts, expenseId]
      );
    });
  },
};
