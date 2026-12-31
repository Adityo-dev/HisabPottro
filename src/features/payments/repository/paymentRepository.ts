import { httpClient } from '@/lib/api/httpClient';
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  PaymentAccountSummary,
  PaymentRecordItem,
  PaymentsOverviewData,
} from '../types/payment.types';

interface BackendPaymentsResponse {
  readonly totalInPaisa: number;
  readonly totalOutPaisa: number;
  readonly netPaisa: number;
  readonly accounts: readonly {
    readonly method: PaymentMethodCode;
    readonly totalInPaisa: number;
    readonly totalOutPaisa: number;
    readonly netPaisa: number;
    readonly txCount: number;
  }[];
  readonly records: readonly {
    readonly id: string;
    readonly partyType: 'customer' | 'supplier' | null;
    readonly partyId: string | null;
    readonly partyName: string | null;
    readonly referenceType: string;
    readonly referenceId: string;
    readonly direction: 'in' | 'out';
    readonly method: PaymentMethodCode;
    readonly amountPaisa: number;
    readonly note: string | null;
    readonly paidAt: string;
  }[];
}

export const paymentRepository = {
  async getPaymentsOverview(
    _shopId: string,
    params?: {
      direction?: 'all' | 'in' | 'out';
      method?: PaymentMethodCode | 'all';
      search?: string;
    }
  ): Promise<PaymentsOverviewData> {
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;

    const data = await httpClient.get<BackendPaymentsResponse>('/api/v1/payments', {
      query: {
        direction: params?.direction ?? 'all',
        method: params?.method ?? 'all',
        search,
        limit: 200,
      },
    });

    const accounts: PaymentAccountSummary[] = data.accounts.map((acc) => ({
      method: acc.method,
      label: PAYMENT_METHOD_LABELS[acc.method] ?? acc.method,
      totalInPaisa: Math.round(acc.totalInPaisa),
      totalOutPaisa: Math.round(acc.totalOutPaisa),
      netPaisa: Math.round(acc.netPaisa),
      txCount: Number(acc.txCount),
    }));

    const records: PaymentRecordItem[] = data.records.map((rec) => ({
      id: rec.id,
      partyType:
        rec.partyType === 'customer'
          ? 'customer'
          : rec.partyType === 'supplier'
            ? 'supplier'
            : null,
      partyId: rec.partyId ?? null,
      partyName: rec.partyName ?? null,
      referenceType: rec.referenceType,
      referenceId: rec.referenceId,
      direction: rec.direction === 'out' ? 'out' : 'in',
      method: rec.method,
      amountPaisa: Math.round(rec.amountPaisa),
      note: rec.note ?? null,
      paidAt: rec.paidAt,
    }));

    return {
      totalInPaisa: Math.round(data.totalInPaisa),
      totalOutPaisa: Math.round(data.totalOutPaisa),
      netPaisa: Math.round(data.netPaisa),
      accounts,
      records,
    };
  },
};
