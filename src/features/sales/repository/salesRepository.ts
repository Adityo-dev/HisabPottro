import { ApiClientError, httpClient } from '@/lib/api/httpClient';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import {
  calculateDueAmountPaisa,
  calculatePaidAmountPaisa,
} from '@/lib/utils/calculations/payment.calculation';
import { calculateInvoiceTotals } from '@/lib/utils/calculations/sales.calculation';
import { createUuid } from '@/lib/utils/ids';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  CreateSaleInput,
  PosProductOption,
  ReturnSaleInput,
  SaleDetail,
  SaleLineDetail,
  SaleListItem,
  SalePaymentDetail,
  ShopCheckoutSettings,
} from '../types/sales.types';

interface BackendShopResponse {
  readonly settings?: {
    readonly allowNegativeStock?: boolean;
    readonly defaultTaxPercent?: number | string;
    readonly roundToTaka?: boolean;
    readonly receiptWidthMm?: number;
  } | null;
}

interface BackendProductDto {
  readonly id: string;
  readonly categoryId: string;
  readonly category?: { readonly id: string; readonly name: string } | null;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number | string;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number | string;
  readonly currentStock?: number;
}

interface BackendSaleListDto {
  readonly id: string;
  readonly invoiceNo: string;
  readonly customerId: string | null;
  readonly customer?: {
    readonly id: string;
    readonly name: string;
    readonly phone: string | null;
  } | null;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly duePaisa?: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly itemCount?: number;
  readonly _count?: { readonly items: number };
  readonly soldAt: string;
}

interface BackendSaleLineDto {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number | string;
  readonly baseQuantity: number | string;
  readonly conversionFactor: number | string;
  readonly unitPricePaisa: number;
  readonly costPricePaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
  readonly returnedDisplayQuantity?: number;
}

interface BackendSalePaymentDto {
  readonly id: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

interface BackendSaleDetailDto extends BackendSaleListDto {
  readonly shop?: {
    readonly id: string;
    readonly name: string;
    readonly phone: string;
    readonly address: string;
  } | null;
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly roundOffPaisa: number;
  readonly note: string | null;
  readonly items: readonly BackendSaleLineDto[];
  readonly payments?: readonly BackendSalePaymentDto[];
}

export const salesRepository = {
  async getShopCheckoutSettings(_shopId: string): Promise<ShopCheckoutSettings> {
    const shop = await httpClient.get<BackendShopResponse>('/api/v1/shop');
    const s = shop.settings;
    return {
      allowNegativeStock: Boolean(s?.allowNegativeStock),
      defaultTaxPercent: Number(s?.defaultTaxPercent ?? 0),
      roundToTaka: Boolean(s?.roundToTaka),
      receiptWidthMm: Number(s?.receiptWidthMm ?? 58),
    };
  },

  async getPosProducts(
    _shopId: string,
    params?: { search?: string; categoryId?: string | null }
  ): Promise<readonly PosProductOption[]> {
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;
    const products = await httpClient.getAllPages<BackendProductDto>(
      '/api/v1/products',
      {
        query: {
          status: 'active',
          categoryId: params?.categoryId || undefined,
          search,
        },
      }
    );

    return products.map((p) => ({
      id: p.id,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? 'অন্যান্য',
      name: p.name,
      sku: p.sku,
      barcode: p.barcode ?? null,
      baseUnit: p.baseUnit,
      packUnit: p.packUnit ?? null,
      packConversionFactor: Number(p.packConversionFactor ?? 1),
      purchasePricePaisa: Math.round(p.purchasePricePaisa),
      sellingPricePaisa: Math.round(p.sellingPricePaisa),
      wholesalePricePaisa: Math.round(p.wholesalePricePaisa),
      minStock: Number(p.minStock ?? 0),
      currentStock: Number(p.currentStock ?? 0),
    }));
  },

  async createSale(
    _shopId: string,
    _userId: string,
    input: CreateSaleInput
  ): Promise<string> {
    if (input.items.length === 0) {
      throw new Error(
        biText(
          'বিক্রির জন্য কমপক্ষে একটি পণ্য যোগ করুন',
          'Add at least one item to complete the sale'
        )
      );
    }

    const totals = calculateInvoiceTotals({
      lines: input.items.map((item) => ({
        quantity: item.displayQuantity,
        unitPricePaisa: item.unitPricePaisa,
        lineDiscountPaisa: item.lineDiscountPaisa,
      })),
      orderDiscountMode: input.orderDiscountMode,
      orderDiscountValue: input.orderDiscountValue,
      taxRatePercent: input.taxRatePercent,
      roundToTaka: input.roundToTaka,
    });

    const tenderedPaisa = calculatePaidAmountPaisa(input.payments);
    const appliedPaidPaisa = Math.min(totals.grandTotalPaisa, tenderedPaisa);
    const duePaisa = calculateDueAmountPaisa(
      totals.grandTotalPaisa,
      appliedPaidPaisa
    );

    if (duePaisa > 0 && !input.customerId) {
      throw new Error(
        biText(
          'বাকি বিক্রির জন্য একজন কাস্টমার নির্বাচন করুন',
          'Select a customer for credit sale'
        )
      );
    }

    const positivePayments = input.payments
      .filter((p) => Math.round(p.amountPaisa) > 0)
      .map((p) => ({
        method: p.method,
        amountPaisa: Math.round(p.amountPaisa),
      }));

    const created = await httpClient.post<{ readonly id: string }>(
      '/api/v1/sales',
      {
        customerId: input.customerId ?? null,
        lines: input.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId ?? null,
          quantity: item.displayQuantity,
          usePack: item.conversionFactor > 1,
          useWholesalePrice: false,
          lineDiscountPaisa: Math.max(0, Math.round(item.lineDiscountPaisa)),
        })),
        orderDiscountMode: input.orderDiscountMode,
        orderDiscountValue: input.orderDiscountValue,
        taxRatePercent: input.taxRatePercent,
        roundToTaka: input.roundToTaka,
        paidPaisa: tenderedPaisa,
        method: positivePayments[0]?.method ?? 'cash',
        payments: positivePayments,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return created.id;
  },

  async getSalesHistory(
    _shopId: string,
    params?: { search?: string; filter?: string }
  ): Promise<readonly SaleListItem[]> {
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;
    const filter = params?.filter ?? 'all';

    const res = await httpClient.requestEnvelope<BackendSaleListDto[]>(
      '/api/v1/sales',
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
        customerId: dto.customerId ?? null,
        customerName: dto.customer?.name ?? 'নগদ কাস্টমার',
        grandTotalPaisa: total,
        paidPaisa: paid,
        duePaisa: Math.max(0, dto.duePaisa ?? total - paid),
        paymentStatus: dto.paymentStatus,
        status: dto.status,
        itemCount: Number(dto.itemCount ?? dto._count?.items ?? 0),
        soldAt: dto.soldAt,
      };
    });
  },

  async getSaleById(saleId: string): Promise<SaleDetail | null> {
    try {
      const dto = await httpClient.get<BackendSaleDetailDto>(
        `/api/v1/sales/${saleId}`
      );
      const sessionShop = useSessionStore.getState().shop;
      const total = Math.round(dto.grandTotalPaisa);
      const paid = Math.round(dto.paidPaisa);

      const items: SaleLineDetail[] = dto.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        unitName: item.unitName,
        displayQuantity: Number(item.displayQuantity),
        baseQuantity: Number(item.baseQuantity),
        conversionFactor: Math.max(1, Number(item.conversionFactor ?? 1)),
        unitPricePaisa: Math.round(item.unitPricePaisa),
        costPricePaisa: Math.round(item.costPricePaisa),
        discountPaisa: Math.round(item.discountPaisa),
        netTotalPaisa: Math.round(item.netTotalPaisa),
        returnedDisplayQuantity: Number(item.returnedDisplayQuantity ?? 0),
      }));

      const payments: SalePaymentDetail[] = (dto.payments ?? []).map((p) => ({
        id: p.id,
        direction: p.direction === 'out' ? 'out' : 'in',
        method: p.method,
        amountPaisa: Math.round(p.amountPaisa),
        note: p.note ?? null,
        paidAt: p.paidAt,
      }));

      return {
        id: dto.id,
        invoiceNo: dto.invoiceNo,
        customerId: dto.customerId ?? null,
        customerName: dto.customer?.name ?? 'নগদ কাস্টমার',
        customerPhone: dto.customer?.phone ?? null,
        shopName: dto.shop?.name ?? sessionShop?.name ?? 'HisabPottro',
        shopPhone: dto.shop?.phone ?? sessionShop?.phone ?? '',
        shopAddress: dto.shop?.address ?? sessionShop?.address ?? '',
        subtotalPaisa: Math.round(dto.subtotalPaisa),
        discountPaisa: Math.round(dto.discountPaisa),
        taxPaisa: Math.round(dto.taxPaisa),
        roundOffPaisa: Math.round(dto.roundOffPaisa),
        grandTotalPaisa: total,
        paidPaisa: paid,
        duePaisa: Math.max(0, dto.duePaisa ?? total - paid),
        paymentStatus: dto.paymentStatus,
        status: dto.status,
        note: dto.note ?? null,
        itemCount: Number(dto.itemCount ?? items.length),
        soldAt: dto.soldAt,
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

  async collectSaleInvoiceDue(
    _shopId: string,
    _userId: string,
    params: {
      saleId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }
  ): Promise<void> {
    const amount = Math.round(params.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'জমার পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        )
      );
    }

    await httpClient.post(
      `/api/v1/sales/${params.saleId}/payments`,
      {
        method: params.method,
        amountPaisa: amount,
        note: params.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );
  },

  async returnSale(
    _shopId: string,
    _userId: string,
    input: ReturnSaleInput
  ): Promise<number> {
    const activeReturns = input.items.filter((i) => i.returnDisplayQuantity > 0);
    if (activeReturns.length === 0) {
      throw new Error(
        biText(
          'রিটার্নের জন্য কমপক্ষে একটি পণ্যের পরিমাণ দিন',
          'Enter return quantity for at least one item'
        )
      );
    }

    const res = await httpClient.post<{ readonly totalReturnValuePaisa?: number }>(
      `/api/v1/sales/${input.saleId}/return`,
      {
        lines: activeReturns.map((ret) => ({
          saleItemId: ret.saleItemId,
          returnQuantity: ret.returnDisplayQuantity,
        })),
        refundPaisa: Math.max(0, Math.round(input.cashRefundPaisa)),
        method: input.refundMethod,
        note: input.note?.trim() || null,
      },
      { idempotencyKey: createUuid() }
    );

    return Math.round(res.totalReturnValuePaisa ?? 0);
  },
};
