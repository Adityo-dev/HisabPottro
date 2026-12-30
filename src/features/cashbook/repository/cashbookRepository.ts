import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import type { CashbookEntryType } from '@/lib/types/common.types';
import { getDateRange } from '@/lib/utils/date';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  CashbookAccountBalance,
  CashbookEntryItem,
  CashbookOverviewData,
  CreateCashEntryInput,
} from '../types/cashbook.types';

const METHOD_LIST: readonly PaymentMethodCode[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'card',
  'other',
];

interface CashbookSqlRow {
  id: string;
  entry_type: string;
  payment_method: string;
  amount_paisa: number;
  category_label: string;
  reference_type: string | null;
  reference_id: string | null;
  note: string | null;
  entry_at: string;
}

export const cashbookRepository = {
  async getCashbookOverview(
    shopId: string,
    params?: {
      preset?: DashboardDatePreset;
      typeFilter?: 'all' | 'in' | 'out';
      method?: PaymentMethodCode | 'all';
      search?: string;
    }
  ): Promise<CashbookOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const preset = params?.preset ?? 'today';
    const range = getDateRange(preset);

    const openingRow = await db.getFirstAsync<{ opening_balance: number | null }>(
      `SELECT COALESCE(SUM(
        CASE WHEN entry_type IN ('OPENING', 'CASH_IN') THEN amount_paisa ELSE -amount_paisa END
      ), 0) AS opening_balance
      FROM cashbook_entries
      WHERE shop_id = ? AND deleted_at IS NULL AND entry_at < ?`,
      [shopId, range.startIso]
    );
    const openingBalancePaisa = Math.round(openingRow?.opening_balance ?? 0);

    const accountRows = await db.getAllAsync<{
      payment_method: string;
      balance_paisa: number | null;
    }>(
      `SELECT payment_method,
              COALESCE(SUM(CASE WHEN entry_type IN ('OPENING', 'CASH_IN') THEN amount_paisa ELSE -amount_paisa END), 0) AS balance_paisa
       FROM cashbook_entries
       WHERE shop_id = ? AND deleted_at IS NULL
       GROUP BY payment_method`,
      [shopId]
    );

    const balanceMap = new Map<PaymentMethodCode, number>();
    for (const r of accountRows) {
      balanceMap.set(
        r.payment_method as PaymentMethodCode,
        Math.round(r.balance_paisa ?? 0)
      );
    }

    const accounts: CashbookAccountBalance[] = METHOD_LIST.map((code) => ({
      method: code,
      label: PAYMENT_METHOD_LABELS[code],
      balancePaisa: balanceMap.get(code) ?? 0,
    }));

    const rows = await db.getAllAsync<CashbookSqlRow>(
      `SELECT id, entry_type, payment_method, amount_paisa, category_label,
              reference_type, reference_id, note, entry_at
       FROM cashbook_entries
       WHERE shop_id = ? AND deleted_at IS NULL AND entry_at >= ? AND entry_at <= ?
       ORDER BY entry_at DESC, created_at DESC`,
      [shopId, range.startIso, range.endIso]
    );

    let cashInPaisa = 0;
    let cashOutPaisa = 0;

    const periodEntries: CashbookEntryItem[] = rows.map((r) => {
      const entryType = r.entry_type as CashbookEntryType;
      const amount = Math.round(r.amount_paisa);
      if (entryType === 'CASH_IN' || entryType === 'OPENING') {
        cashInPaisa += amount;
      } else {
        cashOutPaisa += amount;
      }
      return {
        id: r.id,
        entryType,
        paymentMethod: (r.payment_method as PaymentMethodCode) || 'cash',
        amountPaisa: amount,
        categoryLabel: r.category_label,
        referenceType: r.reference_type,
        referenceId: r.reference_id,
        note: r.note,
        entryAt: r.entry_at,
      };
    });

    const netPeriodPaisa = cashInPaisa - cashOutPaisa;
    const closingBalancePaisa = openingBalancePaisa + netPeriodPaisa;

    const typeFilter = params?.typeFilter ?? 'all';
    const methodFilter = params?.method ?? 'all';
    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();

    const filtered = periodEntries.filter((entry) => {
      if (
        typeFilter === 'in' &&
        entry.entryType !== 'CASH_IN' &&
        entry.entryType !== 'OPENING'
      ) {
        return false;
      }
      if (typeFilter === 'out' && entry.entryType !== 'CASH_OUT') {
        return false;
      }
      if (methodFilter !== 'all' && entry.paymentMethod !== methodFilter) {
        return false;
      }
      if (!query) return true;
      return (
        entry.categoryLabel.toLowerCase().includes(query) ||
        (entry.note?.toLowerCase().includes(query) ?? false) ||
        (PAYMENT_METHOD_LABELS[entry.paymentMethod]?.toLowerCase().includes(query) ??
          false)
      );
    });

    return {
      preset,
      openingBalancePaisa,
      cashInPaisa,
      cashOutPaisa,
      netPeriodPaisa,
      closingBalancePaisa,
      accounts,
      entries: filtered,
    };
  },

  async createCashEntry(
    shopId: string,
    userId: string,
    input: CreateCashEntryInput
  ): Promise<string> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    const amount = Math.round(input.amountPaisa);

    if (amount <= 0) {
      throw new Error(
        biText('টাকার পরিমাণ ০-এর বেশি হতে হবে', 'Amount must be greater than 0')
      );
    }

    await db.runAsync(
      `INSERT INTO cashbook_entries
        (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
         reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?, ?, ?, ?, NULL)`,
      [
        id,
        shopId,
        input.entryType,
        input.paymentMethod,
        amount,
        input.categoryLabel.trim(),
        id,
        input.note?.trim() || null,
        ts,
        userId,
        ts,
        ts,
      ]
    );

    return id;
  },
};
