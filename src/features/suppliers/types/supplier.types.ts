import type { PaymentMethodCode } from '@/lib/constants/app';
import type { LedgerEntryType } from '@/lib/types/common.types';

export interface SupplierListItem {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly companyName: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly totalPurchasePaisa: number;
  readonly totalPaidPaisa: number;
  readonly currentPayablePaisa: number;
  readonly purchaseCount: number;
  readonly createdAt: string;
}

export interface SupplierLedgerItem {
  readonly id: string;
  readonly entryType: LedgerEntryType;
  readonly debitPaisa: number;
  readonly creditPaisa: number;
  readonly runningPayablePaisa: number;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly paymentMethod?: PaymentMethodCode | null;
  readonly note: string | null;
  readonly entryDate: string;
}

export interface SupplierPaymentItem {
  readonly id: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

export interface SupplierDetail extends SupplierListItem {
  readonly ledgerEntries: readonly SupplierLedgerItem[];
  readonly paymentHistory: readonly SupplierPaymentItem[];
}

export interface SaveSupplierInput {
  readonly name: string;
  readonly companyName: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly openingPayablePaisa?: number;
}

export interface PaySupplierInput {
  readonly supplierId: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
}
