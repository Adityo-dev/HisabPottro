import { ApiClientError, httpClient } from '@/lib/api/httpClient';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import { calculatePaidAmountPaisa } from '@/lib/utils/calculations/payment.calculation';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid } from '@/lib/utils/ids';

import type {
  CreatePurchaseInput,
  PurchaseDetail,
  PurchaseLineDetail,
  PurchaseListItem,
  PurchasePaymentDetail,
  PurchaseProductOption,
  ReturnPurchaseInput,
} from '../types/purchase.types';

interface BackendProductDto {
  readonly id: string;
  readonly name: string;
  readonly sku: string;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number | string;
  readonly purchasePricePaisa: number;
  readonly trackExpiry: boolean;
  readonly currentStock?: number;
}

interface BackendPurchaseListDto {
  readonly id: string;
  readonly invoiceNo: string;
  readonly supplierId: string;
  readonly supplier?: {
    readonly id: string;
    readonly name: string;
    readonly companyName: string;
    readonly phone?: string;
  } | null;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly payablePaisa?: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly itemCount?: number;
  readonly _count?: { readonly items: number };
  readonly purchasedAt: string;
}

interface BackendPurchaseLineDto {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number | string;
  readonly baseQuantity: number | string;
  readonly conversionFactor: number | string;
  readonly unitCostPaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly returnedDisplayQuantity?: number;
  readonly currentProductStock?: number;
}

interface BackendPurchasePaymentDto {
  readonly id: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

interface BackendPurchaseDetailDto extends BackendPurchaseListDto {
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly note: string | null;
  readonly items: readonly BackendPurchaseLineDto[];
  readonly payments?: readonly BackendPurchasePaymentDto[];
}

export const purchaseRepository = {
  async getPurchaseProducts(
    _shopId: string,
    search?: string
  ): Promise<readonly PurchaseProductOption[]> {
    const rawSearch = search?.trim();
    const normalizedSearch = rawSearch
      ? normalizeDigitsToEnglish(rawSearch)
      : undefined;
    const products = await httpClient.getAllPages<BackendProductDto>(
      '/api/v1/products',
      {
        query: {
          status: 'active',
          search: normalizedSearch,
        },
      }
    );

    return products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      baseUnit: p.baseUnit,
      packUnit: p.packUnit ?? null,
      packConversionFactor: Number(p.packConversionFactor ?? 1),
      purchasePricePaisa: Math.round(p.purchasePricePaisa),
      trackExpiry: Boolean(p.trackExpiry),
      currentStock: Number(p.currentStock ?? 0),
    }));
  },

  async createPurchase(
    _shopId: string,
    _userId: string,
    input: CreatePurchaseInput
  ): Promise<string> {
    if (!input.supplierId) {
      throw new Error(
        biText('একজন সাপ্লায়ার নির্বাচন করুন', 'Select a supplier')
      );
    }
    if (input.items.length === 0) {
      throw new Error(
        biText(
          'ক্রয়ের জন্য কমপক্ষে একটি পণ্য যোগ করুন',
          'Add at least one product to purchase'
        )
      );
    }

    const tenderedPaisa = calculatePaidAmountPaisa(input.payments);
    const positivePayments = input.payments
      .filter((p) => Math.round(p.amountPaisa) > 0)
      .map((p) => ({
        method: p.method,
        amountPaisa: Math.round(p.amountPaisa),
      }));

    const created = await httpClient.post<{ readonly id: string }>(
      '/api/v1/purchases',
      {
        supplierId: input.supplierId,
        lines: input.items.map((item) => ({
          productId: item.productId,
          variantId: null,
          quantity: item.displayQuantity,
          usePack: item.conversionFactor > 1,
          unitCostPaisa: Math.round(item.unitCostPaisa),
          lineDiscountPaisa: Math.max(0, Math.round(item.lineDiscountPaisa)),
          batchNumber: item.batchNumber?.trim() || null,
          expiryDate: item.expiryDate?.trim() || null,
        })),
        orderDiscountMode: input.orderDiscountMode,
        orderDiscountValue: input.orderDiscountValue,
        taxRatePercent: input.taxRatePercent,
        paidPaisa: tenderedPaisa,
        method: positivePayments[0]?.method ?? 'cash',
        payments: positivePayments,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return created.id;
  },

  async getPurchasesHistory(
    _shopId: string,
    params?: { search?: string; filter?: string }
  ): Promise<readonly PurchaseListItem[]> {
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;
    const filter = params?.filter ?? 'all';

    const res = await httpClient.requestEnvelope<BackendPurchaseListDto[]>(
      '/api/v1/purchases',
      {
        query: {
          page: 1,
          limit: 100,
          search,
          filter: filter !== 'all' ? filter : undefined,
        },
      }
    );

    return res.data.map((dto) => {
      const total = Math.round(dto.grandTotalPaisa);
      const paid = Math.round(dto.paidPaisa);
      return {
        id: dto.id,
        invoiceNo: dto.invoiceNo,
        supplierId: dto.supplierId,
        supplierName: dto.supplier?.name ?? '',
        companyName: dto.supplier?.companyName ?? '',
        grandTotalPaisa: total,
        paidPaisa: paid,
        payablePaisa: Math.max(0, dto.payablePaisa ?? total - paid),
        paymentStatus: dto.paymentStatus,
        status: dto.status,
        itemCount: Number(dto.itemCount ?? dto._count?.items ?? 0),
        purchasedAt: dto.purchasedAt,
      };
    });
  },

  async getPurchaseById(purchaseId: string): Promise<PurchaseDetail | null> {
    try {
      const dto = await httpClient.get<BackendPurchaseDetailDto>(
        `/api/v1/purchases/${purchaseId}`
      );
      const total = Math.round(dto.grandTotalPaisa);
      const paid = Math.round(dto.paidPaisa);

      const items: PurchaseLineDetail[] = dto.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        unitName: item.unitName,
        displayQuantity: Number(item.displayQuantity),
        baseQuantity: Number(item.baseQuantity),
        conversionFactor: Math.max(1, Number(item.conversionFactor ?? 1)),
        unitCostPaisa: Math.round(item.unitCostPaisa),
        discountPaisa: Math.round(item.discountPaisa),
        netTotalPaisa: Math.round(item.netTotalPaisa),
        batchNumber: item.batchNumber ?? null,
        expiryDate: item.expiryDate ?? null,
        returnedDisplayQuantity: Number(item.returnedDisplayQuantity ?? 0),
        currentProductStock: Number(item.currentProductStock ?? 0),
      }));

      const payments: PurchasePaymentDetail[] = (dto.payments ?? []).map(
        (p) => ({
          id: p.id,
          direction: p.direction === 'in' ? 'in' : 'out',
          method: p.method,
          amountPaisa: Math.round(p.amountPaisa),
          note: p.note ?? null,
          paidAt: p.paidAt,
        })
      );

      return {
        id: dto.id,
        invoiceNo: dto.invoiceNo,
        supplierId: dto.supplierId,
        supplierName: dto.supplier?.name ?? '',
        companyName: dto.supplier?.companyName ?? '',
        supplierPhone: dto.supplier?.phone ?? '',
        subtotalPaisa: Math.round(dto.subtotalPaisa),
        discountPaisa: Math.round(dto.discountPaisa),
        taxPaisa: Math.round(dto.taxPaisa),
        grandTotalPaisa: total,
        paidPaisa: paid,
        payablePaisa: Math.max(0, dto.payablePaisa ?? total - paid),
        paymentStatus: dto.paymentStatus,
        status: dto.status,
        note: dto.note ?? null,
        itemCount: Number(dto.itemCount ?? items.length),
        purchasedAt: dto.purchasedAt,
        items,
        payments,
      };
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async payPurchaseInvoiceDue(
    _shopId: string,
    _userId: string,
    params: {
      purchaseId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }
  ): Promise<void> {
    const amount = Math.round(params.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        )
      );
    }

    await httpClient.post(
      `/api/v1/purchases/${params.purchaseId}/payments`,
      {
        method: params.method,
        amountPaisa: amount,
        note: params.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );
  },

  async returnPurchase(
    _shopId: string,
    _userId: string,
    input: ReturnPurchaseInput
  ): Promise<number> {
    const activeReturns = input.items.filter((i) => i.returnDisplayQuantity > 0);
    if (activeReturns.length === 0) {
      throw new Error(
        biText(
          'কমপক্ষে একটি পণ্যের রিটার্ন পরিমাণ দিন',
          'Enter return quantity for at least one product'
        )
      );
    }

    const res = await httpClient.post<{ readonly totalReturnValuePaisa?: number }>(
      `/api/v1/purchases/${input.purchaseId}/return`,
      {
        lines: activeReturns.map((ret) => ({
          purchaseItemId: ret.purchaseItemId,
          returnQuantity: ret.returnDisplayQuantity,
        })),
        refundReceivedPaisa: Math.max(
          0,
          Math.round(input.cashRefundReceivedPaisa)
        ),
        method: input.refundMethod,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return Math.round(res.totalReturnValuePaisa ?? 0);
  },
};
