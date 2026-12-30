import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import type { DiscountMode } from '@/lib/utils/calculations/sales.calculation';

export interface PosProductOption {
  readonly id: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number;
  readonly currentStock: number;
}

export interface ShopCheckoutSettings {
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number;
  readonly roundToTaka: boolean;
  readonly receiptWidthMm: number;
}

export interface SalePaymentInput {
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
}

export interface CreateSaleLineInput {
  readonly productId: string;
  readonly variantId: string | null;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number;
  readonly conversionFactor: number;
  readonly unitPricePaisa: number;
  readonly costPricePaisa: number;
  readonly lineDiscountPaisa: number;
}

export interface CreateSaleInput {
  readonly customerId: string | null;
  readonly items: readonly CreateSaleLineInput[];
  readonly orderDiscountMode: DiscountMode;
  readonly orderDiscountValue: number;
  readonly taxRatePercent: number;
  readonly roundToTaka: boolean;
  readonly payments: readonly SalePaymentInput[];
  readonly note: string | null;
}

export interface SaleListItem {
  readonly id: string;
  readonly invoiceNo: string;
  readonly customerId: string | null;
  readonly customerName: string;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly duePaisa: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly itemCount: number;
  readonly soldAt: string;
}

export interface SaleLineDetail {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number;
  readonly baseQuantity: number;
  readonly conversionFactor: number;
  readonly unitPricePaisa: number;
  readonly costPricePaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
  readonly returnedDisplayQuantity: number;
}

export interface SalePaymentDetail {
  readonly id: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

export interface SaleDetail extends SaleListItem {
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly roundOffPaisa: number;
  readonly note: string | null;
  readonly customerPhone: string | null;
  readonly shopName: string;
  readonly shopPhone: string;
  readonly shopAddress: string;
  readonly items: readonly SaleLineDetail[];
  readonly payments: readonly SalePaymentDetail[];
}

export interface SaleReturnItemInput {
  readonly saleItemId: string;
  readonly returnDisplayQuantity: number;
}

export interface ReturnSaleInput {
  readonly saleId: string;
  readonly items: readonly SaleReturnItemInput[];
  readonly cashRefundPaisa: number;
  readonly refundMethod: PaymentMethodCode;
  readonly note: string;
}
