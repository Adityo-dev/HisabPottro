import { ApiClientError, httpClient } from '@/lib/api/httpClient';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid } from '@/lib/utils/ids';

import type {
  PaySupplierInput,
  SaveSupplierInput,
  SupplierDetail,
  SupplierLedgerItem,
  SupplierListItem,
  SupplierPaymentItem,
} from '../types/supplier.types';

interface BackendSupplierDto {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly companyName: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly totalPurchasePaisa?: number;
  readonly totalPaidPaisa?: number;
  readonly currentPayablePaisa?: number;
  readonly purchaseCount?: number;
}

interface BackendSupplierLedgerEntryDto {
  readonly id: string;
  readonly entryType: LedgerEntryType;
  readonly debitPaisa: number;
  readonly creditPaisa: number;
  readonly runningPayablePaisa?: number;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly paymentMethod?: PaymentMethodCode | null;
  readonly note: string | null;
  readonly entryDate: string;
}

interface BackendSupplierPaymentDto {
  readonly id: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

interface BackendSupplierDetailResponse {
  readonly supplier: BackendSupplierDto;
  readonly totalCreditPaisa: number;
  readonly totalDebitPaisa: number;
  readonly totalPaidPaisa?: number;
  readonly totalPurchasePaisa?: number;
  readonly purchaseCount?: number;
  readonly currentPayablePaisa: number;
  readonly entries: readonly BackendSupplierLedgerEntryDto[];
  readonly paymentHistory?: readonly BackendSupplierPaymentDto[];
}

function mapSupplier(dto: BackendSupplierDto): SupplierListItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    name: dto.name,
    companyName: dto.companyName,
    phone: dto.phone,
    address: dto.address,
    notes: dto.notes ?? null,
    totalPurchasePaisa: Math.round(dto.totalPurchasePaisa ?? 0),
    totalPaidPaisa: Math.round(dto.totalPaidPaisa ?? 0),
    currentPayablePaisa: Math.round(dto.currentPayablePaisa ?? 0),
    purchaseCount: Number(dto.purchaseCount ?? 0),
    createdAt: dto.createdAt,
  };
}

export const supplierRepository = {
  async getSuppliers(
    _shopId: string,
    params?: { search?: string; payableOnly?: boolean }
  ): Promise<readonly SupplierListItem[]> {
    const search = params?.search?.trim();
    const items = await httpClient.getAllPages<BackendSupplierDto>(
      '/api/v1/suppliers',
      {
        query: {
          search: search || undefined,
          payableOnly: params?.payableOnly ? 'true' : undefined,
        },
      }
    );

    return items
      .map(mapSupplier)
      .sort(
        (a, b) =>
          b.currentPayablePaisa - a.currentPayablePaisa ||
          a.name.localeCompare(b.name)
      );
  },

  async getSupplierById(supplierId: string): Promise<SupplierDetail | null> {
    try {
      const detail = await httpClient.get<BackendSupplierDetailResponse>(
        `/api/v1/suppliers/${supplierId}`
      );

      const base = mapSupplier({
        ...detail.supplier,
        totalPurchasePaisa:
          detail.totalPurchasePaisa ?? detail.supplier.totalPurchasePaisa,
        totalPaidPaisa:
          detail.totalPaidPaisa ??
          detail.totalDebitPaisa ??
          detail.supplier.totalPaidPaisa,
        currentPayablePaisa:
          detail.currentPayablePaisa ?? detail.supplier.currentPayablePaisa,
        purchaseCount: detail.purchaseCount ?? detail.supplier.purchaseCount,
      });

      const ledgerEntries: SupplierLedgerItem[] = detail.entries.map(
        (entry) => ({
          id: entry.id,
          entryType: entry.entryType,
          debitPaisa: Math.round(entry.debitPaisa),
          creditPaisa: Math.round(entry.creditPaisa),
          runningPayablePaisa: Math.round(entry.runningPayablePaisa ?? 0),
          referenceType: entry.referenceType,
          referenceId: entry.referenceId,
          paymentMethod: entry.paymentMethod ?? null,
          note: entry.note ?? null,
          entryDate: entry.entryDate,
        })
      );

      const paymentHistory: SupplierPaymentItem[] = (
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

  async createSupplier(
    _shopId: string,
    input: SaveSupplierInput
  ): Promise<string> {
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    const openingPayablePaisa = Math.max(
      0,
      Math.round(input.openingPayablePaisa ?? 0)
    );
    const created = await httpClient.post<BackendSupplierDto>(
      '/api/v1/suppliers',
      {
        name: input.name.trim(),
        companyName: input.companyName.trim(),
        phone: cleanPhone,
        address: input.address.trim(),
        notes: input.notes?.trim() || null,
        openingPayablePaisa,
      }
    );
    return created.id;
  },

  async updateSupplier(
    supplierId: string,
    input: SaveSupplierInput
  ): Promise<void> {
    const cleanPhone = normalizeDigitsToEnglish(input.phone.trim());
    await httpClient.patch(`/api/v1/suppliers/${supplierId}`, {
      name: input.name.trim(),
      companyName: input.companyName.trim(),
      phone: cleanPhone,
      address: input.address.trim(),
      notes: input.notes?.trim() || null,
    });
  },

  async paySupplier(
    _shopId: string,
    _userId: string,
    input: PaySupplierInput
  ): Promise<string> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        )
      );
    }

    const result = await httpClient.post<{
      readonly payment: { readonly id: string };
    }>(
      `/api/v1/suppliers/${input.supplierId}/payments`,
      {
        method: input.method,
        amountPaisa: amount,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return result.payment.id;
  },
};
