import { ApiClientError, httpClient } from '@/lib/api/httpClient';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid } from '@/lib/utils/ids';

import type {
  AddCustomerDueInput,
  CollectDueInput,
  CustomerDetail,
  CustomerLedgerItem,
  CustomerListItem,
  CustomerPaymentItem,
  SaveCustomerInput,
} from '../types/customer.types';

interface BackendCustomerDto {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly totalPurchasePaisa?: number;
  readonly totalDebitPaisa?: number;
  readonly totalPaidPaisa?: number;
  readonly currentDuePaisa?: number;
  readonly saleCount?: number;
}

interface BackendCustomerLedgerEntryDto {
  readonly id: string;
  readonly entryType: LedgerEntryType;
  readonly debitPaisa: number;
  readonly creditPaisa: number;
  readonly runningBalancePaisa?: number;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly paymentMethod?: PaymentMethodCode | null;
  readonly invoiceNo?: string | null;
  readonly note: string | null;
  readonly entryDate: string;
}

interface BackendCustomerPaymentDto {
  readonly id: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

interface BackendCustomerDetailResponse {
  readonly customer: BackendCustomerDto;
  readonly totalDebitPaisa: number;
  readonly totalCreditPaisa: number;
  readonly totalPaidPaisa?: number;
  readonly totalPurchasePaisa?: number;
  readonly saleCount?: number;
  readonly currentDuePaisa: number;
  readonly entries: readonly BackendCustomerLedgerEntryDto[];
  readonly paymentHistory?: readonly BackendCustomerPaymentDto[];
}

function mapCustomer(dto: BackendCustomerDto): CustomerListItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    name: dto.name,
    phone: dto.phone,
    address: dto.address,
    notes: dto.notes ?? null,
    totalPurchasePaisa: Math.round(dto.totalPurchasePaisa ?? 0),
    totalDebitPaisa: Math.round(dto.totalDebitPaisa ?? 0),
    totalPaidPaisa: Math.round(dto.totalPaidPaisa ?? 0),
    currentDuePaisa: Math.round(dto.currentDuePaisa ?? 0),
    saleCount: Number(dto.saleCount ?? 0),
    createdAt: dto.createdAt,
  };
}

export const customerRepository = {
  async getCustomers(
    _shopId: string,
    params?: { search?: string; dueOnly?: boolean }
  ): Promise<readonly CustomerListItem[]> {
    const search = params?.search?.trim();
    const items = await httpClient.getAllPages<BackendCustomerDto>(
      '/api/v1/customers',
      {
        query: {
          search: search || undefined,
          dueOnly: params?.dueOnly ? 'true' : undefined,
        },
      }
    );

    return items
      .map(mapCustomer)
      .sort(
        (a, b) =>
          b.currentDuePaisa - a.currentDuePaisa ||
          a.name.localeCompare(b.name)
      );
  },

  async getCustomerById(customerId: string): Promise<CustomerDetail | null> {
    try {
      const detail = await httpClient.get<BackendCustomerDetailResponse>(
        `/api/v1/customers/${customerId}`
      );

      const base = mapCustomer({
        ...detail.customer,
        totalPurchasePaisa:
          detail.totalPurchasePaisa ?? detail.customer.totalPurchasePaisa,
        totalDebitPaisa:
          detail.totalDebitPaisa ?? detail.customer.totalDebitPaisa,
        totalPaidPaisa:
          detail.totalPaidPaisa ??
          detail.totalCreditPaisa ??
          detail.customer.totalPaidPaisa,
        currentDuePaisa:
          detail.currentDuePaisa ?? detail.customer.currentDuePaisa,
        saleCount: detail.saleCount ?? detail.customer.saleCount,
      });

      const ledgerEntries: CustomerLedgerItem[] = detail.entries.map(
        (entry) => ({
          id: entry.id,
          entryType: entry.entryType,
          debitPaisa: Math.round(entry.debitPaisa),
          creditPaisa: Math.round(entry.creditPaisa),
          runningBalancePaisa: Math.round(entry.runningBalancePaisa ?? 0),
          referenceType: entry.referenceType,
          referenceId: entry.referenceId,
          paymentMethod: entry.paymentMethod ?? null,
          invoiceNo: entry.invoiceNo ?? null,
          note: entry.note ?? null,
          entryDate: entry.entryDate,
        })
      );

      const paymentHistory: CustomerPaymentItem[] = (
        detail.paymentHistory ?? []
      ).map((p) => ({
        id: p.id,
        method: p.method,
        amountPaisa: Math.round(p.amountPaisa),
        note: p.note ?? null,
        paidAt: p.paidAt,
      }));

      return {
        ...base,
        ledgerEntries,
        paymentHistory,
      };
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async createCustomer(
    _shopId: string,
    input: SaveCustomerInput
  ): Promise<string> {
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    const openingDuePaisa = Math.max(
      0,
      Math.round(input.openingDuePaisa ?? 0)
    );
    const created = await httpClient.post<BackendCustomerDto>(
      '/api/v1/customers',
      {
        name: input.name.trim(),
        phone: cleanPhone,
        address: input.address.trim(),
        notes: input.notes?.trim() || null,
        openingDuePaisa,
      }
    );
    return created.id;
  },

  async updateCustomer(
    customerId: string,
    input: SaveCustomerInput
  ): Promise<void> {
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    await httpClient.patch(`/api/v1/customers/${customerId}`, {
      name: input.name.trim(),
      phone: cleanPhone,
      address: input.address.trim(),
      notes: input.notes?.trim() || null,
    });
  },

  async collectDue(
    _shopId: string,
    _userId: string,
    input: CollectDueInput
  ): Promise<string> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'আদায়ের পরিমাণ ০-এর বেশি হতে হবে',
          'Collection amount must be greater than 0'
        )
      );
    }

    const result = await httpClient.post<{
      readonly payment: { readonly id: string };
    }>(
      `/api/v1/customers/${input.customerId}/khata`,
      {
        mode: 'collection',
        amountPaisa: amount,
        method: input.method,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return result.payment.id;
  },

  async addCustomerDue(
    _shopId: string,
    input: AddCustomerDueInput
  ): Promise<string> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'বাকির পরিমাণ ০-এর বেশি হতে হবে',
          'Due amount must be greater than 0'
        )
      );
    }

    const entry = await httpClient.post<{ readonly id: string }>(
      `/api/v1/customers/${input.customerId}/khata`,
      {
        mode: 'due',
        amountPaisa: amount,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return entry.id;
  },
};
