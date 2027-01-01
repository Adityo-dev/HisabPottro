import { httpClient } from '@/lib/api/httpClient';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import type { CashbookEntryType } from '@/lib/types/common.types';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid } from '@/lib/utils/ids';

import type {
  CashbookAccountBalance,
  CashbookEntryItem,
  CashbookOverviewData,
  CreateCashEntryInput,
} from '../types/cashbook.types';

interface BackendCashbookResponse {
  readonly preset?: DashboardDatePreset;
  readonly openingBalancePaisa: number;
  readonly cashInPaisa: number;
  readonly cashOutPaisa: number;
  readonly netPeriodPaisa: number;
  readonly closingBalancePaisa: number;
  readonly accounts?: readonly {
    readonly method: PaymentMethodCode;
    readonly balancePaisa: number;
  }[];
  readonly balancesByMethod?: Partial<Record<PaymentMethodCode, number>>;
  readonly entries: readonly {
    readonly id: string;
    readonly entryType: CashbookEntryType;
    readonly paymentMethod: PaymentMethodCode;
    readonly amountPaisa: number;
    readonly categoryLabel: string;
    readonly referenceType: string | null;
    readonly referenceId: string | null;
    readonly note: string | null;
    readonly entryAt: string;
  }[];
}

const METHOD_LIST: readonly PaymentMethodCode[] = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'card',
  'other',
];

export const cashbookRepository = {
  async getCashbookOverview(
    _shopId: string,
    params?: {
      preset?: DashboardDatePreset;
      typeFilter?: 'all' | 'in' | 'out';
      method?: PaymentMethodCode | 'all';
      search?: string;
    }
  ): Promise<CashbookOverviewData> {
    const preset = params?.preset ?? 'today';
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;

    const res = await httpClient.get<BackendCashbookResponse>('/api/v1/cashbook', {
      query: {
        preset,
        typeFilter: params?.typeFilter ?? 'all',
        method: params?.method ?? 'all',
        search,
        page: 1,
        limit: 100,
      },
    });

    const accountsMap = new Map<PaymentMethodCode, number>();
    if (res.accounts) {
      for (const acc of res.accounts) {
        accountsMap.set(acc.method, Math.round(acc.balancePaisa));
      }
    } else if (res.balancesByMethod) {
      for (const [method, balance] of Object.entries(res.balancesByMethod)) {
        accountsMap.set(method as PaymentMethodCode, Math.round(balance ?? 0));
      }
    }

    const accounts: CashbookAccountBalance[] = METHOD_LIST.map((code) => ({
      method: code,
      label: PAYMENT_METHOD_LABELS[code],
      balancePaisa: accountsMap.get(code) ?? 0,
    }));

    const entries: CashbookEntryItem[] = res.entries.map((entry) => ({
      id: entry.id,
      entryType: entry.entryType,
      paymentMethod: entry.paymentMethod,
      amountPaisa: Math.round(entry.amountPaisa),
      categoryLabel: entry.categoryLabel,
      referenceType: entry.referenceType ?? null,
      referenceId: entry.referenceId ?? null,
      note: entry.note ?? null,
      entryAt: entry.entryAt,
    }));

    return {
      preset: res.preset ?? preset,
      openingBalancePaisa: Math.round(res.openingBalancePaisa),
      cashInPaisa: Math.round(res.cashInPaisa),
      cashOutPaisa: Math.round(res.cashOutPaisa),
      netPeriodPaisa: Math.round(res.netPeriodPaisa),
      closingBalancePaisa: Math.round(res.closingBalancePaisa),
      accounts,
      entries,
    };
  },

  async createCashEntry(
    _shopId: string,
    _userId: string,
    input: CreateCashEntryInput
  ): Promise<string> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText('টাকার পরিমাণ ০-এর বেশি হতে হবে', 'Amount must be greater than 0')
      );
    }

    const created = await httpClient.post<{ readonly id: string }>(
      '/api/v1/cashbook',
      {
        entryType: input.entryType,
        paymentMethod: input.paymentMethod,
        amountPaisa: amount,
        categoryLabel: input.categoryLabel.trim(),
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return created.id;
  },
};
