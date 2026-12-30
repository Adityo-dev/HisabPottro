import type { PaymentMethodCode } from '@/lib/constants/app';
import type { LedgerEntryType } from '@/lib/types/common.types';

export interface CustomerListItem {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly totalPurchasePaisa: number;
  readonly totalDebitPaisa?: number;
  readonly totalPaidPaisa: number;
  readonly currentDuePaisa: number;
  readonly saleCount: number;
  readonly createdAt: string;
}

export interface CustomerLedgerItem {
  readonly id: string;
  readonly entryType: LedgerEntryType;
  readonly debitPaisa: number;
  readonly creditPaisa: number;
  readonly runningBalancePaisa: number;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly paymentMethod?: PaymentMethodCode | null;
  readonly invoiceNo?: string | null;
  readonly note: string | null;
  readonly entryDate: string;
}

export interface CustomerPaymentItem {
  readonly id: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

export interface CustomerDetail extends CustomerListItem {
  readonly ledgerEntries: readonly CustomerLedgerItem[];
  readonly paymentHistory: readonly CustomerPaymentItem[];
}

export interface SaveCustomerInput {
  readonly name: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
  readonly openingDuePaisa?: number;
}

export interface CollectDueInput {
  readonly customerId: string;
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
}

export interface AddCustomerDueInput {
  readonly customerId: string;
  readonly amountPaisa: number;
  readonly note: string | null;
}
