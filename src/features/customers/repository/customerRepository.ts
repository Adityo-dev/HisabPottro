import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { PaymentMethodCode } from '@/lib/constants/app';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  AddCustomerDueInput,
  CollectDueInput,
  CustomerDetail,
  CustomerLedgerItem,
  CustomerListItem,
  CustomerPaymentItem,
  SaveCustomerInput,
} from '../types/customer.types';

interface CustomerSqlRow {
  id: string;
  shop_id: string;
  name: string;
  phone: string;
  address: string;
  notes: string | null;
  created_at: string;
  total_debit: number | null;
  total_credit: number | null;
  total_sales: number | null;
  sale_count: number | null;
}

interface LedgerSqlRow {
  id: string;
  entry_type: string;
  debit_paisa: number;
  credit_paisa: number;
  reference_type: string;
  reference_id: string;
  payment_method: string | null;
  invoice_no: string | null;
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

function mapCustomerRow(row: CustomerSqlRow): CustomerListItem {
  const debit = Math.round(row.total_debit ?? 0);
  const credit = Math.round(row.total_credit ?? 0);
  return {
    id: row.id,
    shopId: row.shop_id,
    name: row.name,
    phone: row.phone,
    address: row.address,
    notes: row.notes,
    totalPurchasePaisa: Math.round(row.total_sales ?? 0),
    totalDebitPaisa: debit,
    totalPaidPaisa: credit,
    currentDuePaisa: debit - credit,
    saleCount: Number(row.sale_count ?? 0),
    createdAt: row.created_at,
  };
}

export const customerRepository = {
  async getCustomers(
    shopId: string,
    params?: { search?: string; dueOnly?: boolean }
  ): Promise<readonly CustomerListItem[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<CustomerSqlRow>(
      `SELECT
        c.id, c.shop_id, c.name, c.phone, c.address, c.notes, c.created_at,
        COALESCE((
          SELECT SUM(le.debit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'customer' AND le.party_id = c.id AND le.deleted_at IS NULL
        ), 0) AS total_debit,
        COALESCE((
          SELECT SUM(le.credit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'customer' AND le.party_id = c.id AND le.deleted_at IS NULL
        ), 0) AS total_credit,
        COALESCE((
          SELECT SUM(s.grand_total_paisa) FROM sales s
          WHERE s.customer_id = c.id AND s.deleted_at IS NULL AND s.status != 'void'
        ), 0) AS total_sales,
        COALESCE((
          SELECT COUNT(*) FROM sales s
          WHERE s.customer_id = c.id AND s.deleted_at IS NULL AND s.status != 'void'
        ), 0) AS sale_count
      FROM customers c
      WHERE c.shop_id = ? AND c.deleted_at IS NULL
      ORDER BY (total_debit - total_credit) DESC, c.name ASC`,
      [shopId]
    );

    const mapped = rows.map(mapCustomerRow);
    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();

    return mapped.filter((item) => {
      if (params?.dueOnly && item.currentDuePaisa <= 0) {
        return false;
      }
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        normalizeDigitsToEnglish(item.phone).includes(query) ||
        item.address.toLowerCase().includes(query)
      );
    });
  },

  async getCustomerById(customerId: string): Promise<CustomerDetail | null> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const row = await db.getFirstAsync<CustomerSqlRow>(
      `SELECT
        c.id, c.shop_id, c.name, c.phone, c.address, c.notes, c.created_at,
        COALESCE((
          SELECT SUM(le.debit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'customer' AND le.party_id = c.id AND le.deleted_at IS NULL
        ), 0) AS total_debit,
        COALESCE((
          SELECT SUM(le.credit_paisa) FROM ledger_entries le
          WHERE le.party_type = 'customer' AND le.party_id = c.id AND le.deleted_at IS NULL
        ), 0) AS total_credit,
        COALESCE((
          SELECT SUM(s.grand_total_paisa) FROM sales s
          WHERE s.customer_id = c.id AND s.deleted_at IS NULL AND s.status != 'void'
        ), 0) AS total_sales,
        COALESCE((
          SELECT COUNT(*) FROM sales s
          WHERE s.customer_id = c.id AND s.deleted_at IS NULL AND s.status != 'void'
        ), 0) AS sale_count
      FROM customers c
      WHERE c.id = ? AND c.deleted_at IS NULL`,
      [customerId]
    );

    if (!row) return null;

    const rawLedger = await db.getAllAsync<LedgerSqlRow>(
      `SELECT le.id, le.entry_type, le.debit_paisa, le.credit_paisa,
              le.reference_type, le.reference_id,
              p.method AS payment_method,
              s.invoice_no AS invoice_no,
              le.note, le.entry_date
       FROM ledger_entries le
       LEFT JOIN payments p
         ON le.reference_type = 'payment' AND p.id = le.reference_id AND p.deleted_at IS NULL
       LEFT JOIN sales s
         ON le.reference_type = 'sale' AND s.id = le.reference_id AND s.deleted_at IS NULL
       WHERE le.party_type = 'customer' AND le.party_id = ? AND le.deleted_at IS NULL
       ORDER BY le.entry_date ASC, le.created_at ASC`,
      [customerId]
    );

    let runningBalance = 0;
    const chronologicalLedger: CustomerLedgerItem[] = rawLedger.map((entry) => {
      runningBalance += Math.round(entry.debit_paisa) - Math.round(entry.credit_paisa);
      return {
        id: entry.id,
        entryType: entry.entry_type as LedgerEntryType,
        debitPaisa: Math.round(entry.debit_paisa),
        creditPaisa: Math.round(entry.credit_paisa),
        runningBalancePaisa: runningBalance,
        referenceType: entry.reference_type,
        referenceId: entry.reference_id,
        paymentMethod: (entry.payment_method as PaymentMethodCode | null) ?? null,
        invoiceNo: entry.invoice_no ?? null,
        note: entry.note,
        entryDate: entry.entry_date,
      };
    });

    const paymentRows = await db.getAllAsync<PaymentSqlRow>(
      `SELECT id, method, amount_paisa, note, paid_at
       FROM payments
       WHERE party_type = 'customer' AND party_id = ? AND deleted_at IS NULL
       ORDER BY paid_at DESC
       LIMIT 60`,
      [customerId]
    );

    const paymentHistory: CustomerPaymentItem[] = paymentRows.map((p) => ({
      id: p.id,
      method: p.method as PaymentMethodCode,
      amountPaisa: Math.round(p.amount_paisa),
      note: p.note,
      paidAt: p.paid_at,
    }));

    return {
      ...mapCustomerRow(row),
      ledgerEntries: chronologicalLedger.reverse(),
      paymentHistory,
    };
  },

  async createCustomer(
    shopId: string,
    input: SaveCustomerInput
  ): Promise<string> {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    const openingDue = Math.max(0, Math.round(input.openingDuePaisa ?? 0));

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO customers
          (id, shop_id, name, phone, address, notes, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          id,
          shopId,
          input.name.trim(),
          cleanPhone,
          input.address.trim(),
          input.notes?.trim() || null,
          ts,
          ts,
        ]
      );

      if (openingDue > 0) {
        await db.runAsync(
          `INSERT INTO ledger_entries
            (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
             reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
           VALUES (?, ?, 'customer', ?, 'OPENING_BALANCE', ?, 0, 'opening', ?, 'পূর্বের বাকি হিসাব', ?, ?, ?, NULL)`,
          [createUuid(), shopId, id, openingDue, id, ts, ts, ts]
        );
      }
    });

    return id;
  },

  async updateCustomer(
    customerId: string,
    input: SaveCustomerInput
  ): Promise<void> {
    const db = await getDatabase();
    const ts = nowIso();
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());

    await db.runAsync(
      `UPDATE customers
       SET name = ?, phone = ?, address = ?, notes = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      [
        input.name.trim(),
        cleanPhone,
        input.address.trim(),
        input.notes?.trim() || null,
        ts,
        customerId,
      ]
    );
  },

  async collectDue(
    shopId: string,
    userId: string,
    input: CollectDueInput
  ): Promise<string> {
    const db = await getDatabase();
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'আদায়ের পরিমাণ ০-এর বেশি হতে হবে',
          'Collection amount must be greater than 0'
        )
      );
    }

    const customer = await db.getFirstAsync<{ id: string; name: string }>(
      `SELECT id, name FROM customers WHERE id = ? AND shop_id = ? AND deleted_at IS NULL`,
      [input.customerId, shopId]
    );
    if (!customer) {
      throw new Error(biText('কাস্টমার পাওয়া যায়নি', 'Customer not found'));
    }

    const ts = nowIso();
    const paymentId = createUuid();
    const noteText =
      input.note?.trim() || biText('বাকি আদায়', 'Due Collection');

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO payments
          (id, shop_id, party_type, party_id, reference_type, reference_id,
           direction, method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, 'customer', ?, 'due_collection', ?, 'in', ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [
          paymentId,
          shopId,
          customer.id,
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
         VALUES (?, ?, 'customer', ?, 'DUE_COLLECTION', 0, ?, 'payment', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          customer.id,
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
         VALUES (?, ?, 'CASH_IN', ?, ?, 'বাকি আদায়', 'payment', ?, ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          input.method,
          amount,
          paymentId,
          `${customer.name} · ${noteText}`,
          ts,
          userId,
          ts,
          ts,
        ]
      );
    });

    return paymentId;
  },

  async addCustomerDue(
    shopId: string,
    input: AddCustomerDueInput
  ): Promise<string> {
    const db = await getDatabase();
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText('বাকির পরিমাণ ০-এর বেশি হতে হবে', 'Due amount must be greater than 0')
      );
    }

    const customer = await db.getFirstAsync<{ id: string; name: string }>(
      `SELECT id, name FROM customers WHERE id = ? AND shop_id = ? AND deleted_at IS NULL`,
      [input.customerId, shopId]
    );
    if (!customer) {
      throw new Error(biText('কাস্টমার পাওয়া যায়নি', 'Customer not found'));
    }

    const ts = nowIso();
    const entryId = createUuid();
    const noteText =
      input.note?.trim() || biText('নতুন বাকি খাতায় যুক্ত', 'Added new khata due');

    await db.runAsync(
      `INSERT INTO ledger_entries
        (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa,
         reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
       VALUES (?, ?, 'customer', ?, 'KHATA_DUE', ?, 0, 'khata_due', ?, ?, ?, ?, ?, NULL)`,
      [entryId, shopId, customer.id, amount, entryId, noteText, ts, ts, ts]
    );

    return entryId;
  },
};
