import type { PaymentStatus } from '@/lib/types/common.types';

export interface PaymentEntryAmount {
  readonly amountPaisa: number;
}

export function calculatePaidAmountPaisa(
  payments: readonly PaymentEntryAmount[]
): number {
  return payments.reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.amountPaisa)),
    0
  );
}

export function calculateDueAmountPaisa(
  grandTotalPaisa: number,
  paidPaisa: number
): number {
  return Math.max(0, Math.round(grandTotalPaisa) - Math.round(paidPaisa));
}

export function calculateChangeAmountPaisa(
  grandTotalPaisa: number,
  tenderedPaisa: number
): number {
  return Math.max(0, Math.round(tenderedPaisa) - Math.round(grandTotalPaisa));
}

export function derivePaymentStatus(
  grandTotalPaisa: number,
  paidPaisa: number
): PaymentStatus {
  const total = Math.max(0, Math.round(grandTotalPaisa));
  const paid = Math.max(0, Math.round(paidPaisa));
  if (total === 0 || paid >= total) {
    return 'paid';
  }
  if (paid > 0) {
    return 'partial';
  }
  return 'due';
}
