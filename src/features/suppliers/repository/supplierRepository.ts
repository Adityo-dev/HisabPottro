import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { PaymentMethodCode } from '@/lib/constants/app';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  PaySupplierInput,
  SaveSupplierInput,
  SupplierDetail,
  SupplierLedgerItem,
  SupplierListItem,
  SupplierPaymentItem,
} from '../types/supplier.types';

interface SupplierSqlRow {
  id: string;
  shop_id: string;
  name: string;
  company_name: string;
  phone: string;
  address: string;
  notes: string | null;
  created_at: string;
  total_debit: number | null;
  total_credit: number | null;
  total_purchases: number | null;
  purchase_count: number | null;
}

interface LedgerSqlRow {
  id: string;
  entry_type: string;
  debit_paisa: number;
  credit_paisa: number;
  reference_type: string;
  reference_id: string;
  payment_method: string | null;
  note: string | null;
  entry_date: string;
}

interface PaymentSqlRow {
  id: string;
  method: string;
  amount_paisa: number;
  note: string | null;
  paid_at: string;
}

function mapSupplierRow(row: SupplierSqlRow): SupplierListItem {
  const debit = Math.round(row.total_debit ?? 0);
  const credit = Math.round(row.total_credit ?? 0);
  return {
    id: row.id,
    shopId: row.shop_id,
    name: row.name,
    companyName: row.company_name,
    phone: row.phone,
    address: row.address,
    notes: row.notes,
    totalPurchasePaisa: Math.round(row.total_purchases ?? 0),
    totalPaidPaisa: debit,
    currentPayablePaisa: credit - debit,
    purchaseCount: Number(row.purchase_count ?? 0),
    createdAt: row.created_at,
  };
}

export const supplierRepository = {
  async getSuppliers(
    shopId: string,
    params?: { search?: string; payableOnly?: boolean }
  ): Promise<readonly SupplierListItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<SupplierSqlRow>(
      `SELECT
        s.id, s.shop_id, s.name, s.company_name, s.phone, s.address, s.notes, s.created_at,
        COALESCE((
          SELECT SUM(le.debit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'supplier' AND le.party_id = s.id AND le.deleted_at IS NULL
        ), 0) AS total_debit,
        COALESCE((
          SELECT SUM(le.credit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'supplier' AND le.party_id = s.id AND le.deleted_at IS NULL
        ), 0) AS total_credit,
        COALESCE((
          SELECT SUM(p.grand_total_paisa) FROM purchases p
          WHERE p.supplier_id = s.id AND p.deleted_at IS NULL AND p.status != 'void'
        ), 0) AS total_purchases,
        COALESCE((
          SELECT COUNT(*) FROM purchases p
          WHERE p.supplier_id = s.id AND p.deleted_at IS NULL AND p.status != 'void'
        ), 0) AS purchase_count
      FROM suppliers s
      WHERE s.shop_id = ? AND s.deleted_at IS NULL
      ORDER BY (total_credit - total_debit) DESC, s.name ASC`,
      [shopId]
    );

    const mapped = rows.map(mapSupplierRow);
    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();

    return mapped.filter((item) => {
      if (params?.payableOnly && item.currentPayablePaisa <= 0) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.companyName.toLowerCase().includes(query) ||
        normalizeDigitsToEnglish(item.phone).includes(query)
      );
    });
  },

  async getSupplierById(supplierId: string): Promise<SupplierDetail | null> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const row = await db.getFirstAsync<SupplierSqlRow>(
      `SELECT
        s.id, s.shop_id, s.name, s.company_name, s.phone, s.address, s.notes, s.created_at,
        COALESCE((
          SELECT SUM(le.debit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'supplier' AND le.party_id = s.id AND le.deleted_at IS NULL
        ), 0) AS total_debit,
        COALESCE((
          SELECT SUM(le.credit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'supplier' AND le.party_id = s.id AND le.deleted_at IS NULL
        ), 0) AS total_credit,
        COALESCE((
          SELECT SUM(p.grand_total_paisa) FROM purchases p
          WHERE p.supplier_id = s.id AND p.deleted_at IS NULL AND p.status != 'void'
        ), 0) AS total_purchases,
        COALESCE((
          SELECT COUNT(*) FROM purchases p
          WHERE p.supplier_id = s.id AND p.deleted_at IS NULL AND p.status != 'void'
        ), 0) AS purchase_count
      FROM suppliers s
      WHERE s.id = ? AND s.deleted_at IS NULL`,
      [supplierId]
    );

    if (!row) return null;

    const rawLedger = await db.getAllAsync<LedgerSqlRow>(
      `SELECT le.id, le.entry_type, le.debit_paisa, le.credit_paisa,
              le.reference_type, le.reference_id,
              p.method AS payment_method,
              le.note, le.entry_date
       FROM ledger_entries le
       LEFT JOIN payments p
         ON le.reference_type = 'payment' AND p.id = le.reference_id AND p.deleted_at IS NULL
       WHERE le.party_type = 'supplier' AND le.party_id = ? AND le.deleted_at IS NULL
       ORDER BY le.entry_date ASC, le.created_at ASC`,
      [supplierId]
    );

    let runningPayable = 0;
    const chronologicalLedger: SupplierLedgerItem[] = rawLedger.map((entry) => {
      runningPayable += Math.round(entry.credit_paisa) - Math.round(entry.debit_paisa);
      return {
        id: entry.id,
        entryType: entry.entry_type as LedgerEntryType,
        debitPaisa: Math.round(entry.debit_paisa),
        creditPaisa: Math.round(entry.credit_paisa),
        runningPayablePaisa: runningPayable,
        referenceType: entry.reference_type,
        referenceId: entry.reference_id,
        paymentMethod: (entry.payment_method as PaymentMethodCode | null) ?? null,
        note: entry.note,
        entryDate: entry.entry_date,
      };
    });

    const paymentRows = await db.getAllAsync<PaymentSqlRow>(
      `SELECT id, method, amount_paisa, note, paid_at
       FROM payments
       WHERE party_type = 'supplier' AND party_id = ? AND deleted_at IS NULL
       ORDER BY paid_at DESC
       LIMIT 60`,
      [supplierId]
    );

    const paymentHistory: SupplierPaymentItem[] = paymentRows.map((p) => ({
      id: p.id,
      method: p.method as PaymentMethodCode,
      amountPaisa: Math.round(p.amount_paisa),
      note: p.note,
      paidAt: p.paid_at,
    }));

    return {
      ...mapSupplierRow(row),
      ledgerEntries: chronologicalLedger.reverse(),
      paymentHistory,
    };
  },

  async createSupplier(
    shopId: string,
    input: SaveSupplierInput
  ): Promise<string> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    const openingPayable = Math.max(0, Math.round(input.openingPayablePaisa ?? 0));

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO suppliers
          (id, shop_id, name, company_name, phone, address, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          id,
          shopId,
          input.name.trim(),
          input.companyName.trim(),
          cleanPhone,
          input.address.trim(),
          input.notes?.trim() || null,
          ts,
          ts,
        ]
      );

      if (openingPayable > 0) {
        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'supplier', ?, 'OPENING_BALANCE', 0, ?, 'opening', ?, 'পূর্বের দেনা হিসাব', ?, ?, ?, NULL)`,
          [createUuid(), shopId, id, openingPayable, id, ts, ts, ts]
        );
      }
    });

    return id;
  },

  async updateSupplier(
    supplierId: string,
    input: SaveSupplierInput
  ): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());

    await db.runAsync(
      `UPDATE suppliers
       SET name = ?, company_name = ?, phone = ?, address = ?, notes = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [
        input.name.trim(),
        input.companyName.trim(),
        cleanPhone,
        input.address.trim(),
        input.notes?.trim() || null,
        ts,
        supplierId,
      ]
    );
  },

  async paySupplier(
    shopId: string,
    userId: string,
    input: PaySupplierInput
  ): Promise<string> {
    const db = await getDatabase();
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        )
      );
    }

    const supplier = await db.getFirstAsync<{ id: string; name: string }>(
      `SELECT id, name FROM suppliers WHERE id = ? AND shop_id = ? AND deleted_at IS NULL`,
      [input.supplierId, shopId]
    );
    if (!supplier) {
      throw new Error(biText('সাপ্লায়ার পাওয়া যায়নি', 'Supplier not found'));
    }

    const ts = nowIso();
    const paymentId = createUuid();
    const noteText =
      input.note?.trim() || biText('বকেয়া পরিশোধ', 'Supplier Payment');

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO payments
          (id, shop_id, party_type, party_id, reference_type, reference_id,
           direction, method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'supplier_payment', ?, 'out', ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          paymentId,
          shopId,
          supplier.id,
          paymentId,
          input.method,
          amount,
          noteText,
          ts,
          userId,
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO ledger_entries
          (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
           reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'supplier', ?, 'SUPPLIER_PAYMENT', ?, 0, 'payment', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          supplier.id,
          amount,
          paymentId,
          noteText,
          ts,
          ts,
          ts,
        ]
      );

      await db.runAsync(
        `INSERT INTO cashbook_entries
          (id, shop_id, entry_type, payment_method, amount_paisa, category_label,
           reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'CASH_OUT', ?, ?, 'সাপ্লায়ার পরিশোধ', 'payment', ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          input.method,
          amount,
          paymentId,
          `${supplier.name} · ${noteText}`,
          ts,
          userId,
          ts,
          ts,
        ]
      );
    });

    return paymentId;
  },
};
