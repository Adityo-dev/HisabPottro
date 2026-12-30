import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DocumentStatus, PaymentStatus } from '@/lib/types/common.types';
import type { DiscountMode } from '@/lib/utils/calculations/sales.calculation';

export interface PurchaseProductOption {
  readonly id: string;
  readonly name: string;
  readonly sku: string;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly trackExpiry: boolean;
  readonly currentStock: number;
}

export interface CreatePurchaseLineInput {
  readonly productId: string;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number;
  readonly conversionFactor: number;
  readonly unitCostPaisa: number;
  readonly lineDiscountPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
}

export interface CreatePurchaseInput {
  readonly supplierId: string;
  readonly items: readonly CreatePurchaseLineInput[];
  readonly orderDiscountMode: DiscountMode;
  readonly orderDiscountValue: number;
  readonly taxRatePercent: number;
  readonly payments: readonly {
    readonly method: PaymentMethodCode;
    readonly amountPaisa: number;
  }[];
  readonly note: string | null;
}

export interface PurchaseListItem {
  readonly id: string;
  readonly invoiceNo: string;
  readonly supplierId: string;
  readonly supplierName: string;
  readonly companyName: string;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly payablePaisa: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly itemCount: number;
  readonly purchasedAt: string;
}

export interface PurchaseLineDetail {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitName: string;
  readonly displayQuantity: number;
  readonly baseQuantity: number;
  readonly conversionFactor: number;
  readonly unitCostPaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly returnedDisplayQuantity: number;
  readonly currentProductStock: number;
}

export interface PurchasePaymentDetail {
  readonly id: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

export interface PurchaseDetail extends PurchaseListItem {
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly note: string | null;
  readonly supplierPhone: string;
  readonly items: readonly PurchaseLineDetail[];
  readonly payments: readonly PurchasePaymentDetail[];
}

export interface ReturnPurchaseInput {
  readonly purchaseId: string;
  readonly items: readonly {
    readonly purchaseItemId: string;
    readonly returnDisplayQuantity: number;
  }[];
  readonly cashRefundReceivedPaisa: number;
  readonly refundMethod: PaymentMethodCode;
  readonly note: string;
}
