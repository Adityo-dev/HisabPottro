import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  PaymentAccountSummary,
  PaymentRecordItem,
  PaymentsOverviewData,
} from '../types/payment.types';

const METHOD_LIST: readonly PaymentMethodCode[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'card',
  'other',
];

interface PaymentSqlRow {
  id: string;
  party_type: string | null;
  party_id: string | null;
  customer_name: string | null;
  supplier_name: string | null;
  reference_type: string;
  reference_id: string;
  direction: string;
  method: string;
  amount_paisa: number;
  note: string | null;
  paid_at: string;
}

export const paymentRepository = {
  async getPaymentsOverview(
    shopId: string,
    params?: {
      direction?: 'all' | 'in' | 'out';
      method?: PaymentMethodCode | 'all';
      search?: string;
    }
  ): Promise<PaymentsOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<PaymentSqlRow>(
      `SELECT p.id, p.party_type, p.party_id,
              c.name AS customer_name, sp.company_name AS supplier_name,
              p.reference_type, p.reference_id, p.direction, p.method,
              p.amount_paisa, p.note, p.paid_at
       FROM payments p
       LEFT JOIN customers c ON p.party_type = 'customer' AND c.id = p.party_id
       LEFT JOIN suppliers sp ON p.party_type = 'supplier' AND sp.id = p.party_id
       WHERE p.shop_id = ? AND p.deleted_at IS NULL
       ORDER BY p.paid_at DESC
       LIMIT 200`,
      [shopId]
    );

    const bucketMap = new Map<
      PaymentMethodCode,
      { totalIn: number; totalOut: number; count: number }
    >();
    for (const code of METHOD_LIST) {
      bucketMap.set(code, { totalIn: 0, totalOut: 0, count: 0 });
    }

    let totalInPaisa = 0;
    let totalOutPaisa = 0;

    const allRecords: PaymentRecordItem[] = rows.map((row) => {
      const direction: 'in' | 'out' = row.direction === 'out' ? 'out' : 'in';
      const method = (row.method as PaymentMethodCode) || 'other';
      const amount = Math.round(row.amount_paisa);

      if (direction === 'in') {
        totalInPaisa += amount;
      } else {
        totalOutPaisa += amount;
      }

      const bucket = bucketMap.get(method) ?? { totalIn: 0, totalOut: 0, count: 0 };
      bucketMap.set(method, {
        totalIn: bucket.totalIn + (direction === 'in' ? amount : 0),
        totalOut: bucket.totalOut + (direction === 'out' ? amount : 0),
        count: bucket.count + 1,
      });

      const partyName =
        row.party_type === 'customer'
          ? row.customer_name
          : row.party_type === 'supplier'
            ? row.supplier_name
            : null;

      return {
        id: row.id,
        partyType:
          row.party_type === 'customer'
            ? 'customer'
            : row.party_type === 'supplier'
              ? 'supplier'
              : null,
        partyId: row.party_id,
        partyName,
        referenceType: row.reference_type,
        referenceId: row.reference_id,
        direction,
        method,
        amountPaisa: amount,
        note: row.note,
        paidAt: row.paid_at,
      };
    });

    const accounts: PaymentAccountSummary[] = METHOD_LIST.map((code) => {
      const b = bucketMap.get(code) ?? { totalIn: 0, totalOut: 0, count: 0 };
      return {
        method: code,
        label: PAYMENT_METHOD_LABELS[code],
        totalInPaisa: b.totalIn,
        totalOutPaisa: b.totalOut,
        netPaisa: b.totalIn - b.totalOut,
        txCount: b.count,
      };
    });

    const directionFilter = params?.direction ?? 'all';
    const methodFilter = params?.method ?? 'all';
    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();

    const filtered = allRecords.filter((item) => {
      if (directionFilter !== 'all' && item.direction !== directionFilter) {
        return false;
      }
      if (methodFilter !== 'all' && item.method !== methodFilter) {
        return false;
      }
      if (!query) return true;
      const methodLabel = (PAYMENT_METHOD_LABELS[item.method] ?? item.method).toLowerCase();
      return (
        methodLabel.includes(query) ||
        (item.partyName?.toLowerCase().includes(query) ?? false) ||
        (item.note?.toLowerCase().includes(query) ?? false)
      );
    });

    return {
      totalInPaisa,
      totalOutPaisa,
      netPaisa: totalInPaisa - totalOutPaisa,
      accounts,
      records: filtered,
    };
  },
};
