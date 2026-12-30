import type { PaymentMethodCode } from '@/lib/constants/app';

export interface PaymentAccountSummary {
  readonly method: PaymentMethodCode;
  readonly label: string;
  readonly totalInPaisa: number;
  readonly totalOutPaisa: number;
  readonly netPaisa: number;
  readonly txCount: number;
}

export interface PaymentRecordItem {
  readonly id: string;
  readonly partyType: 'customer' | 'supplier' | null;
  readonly partyId: string | null;
  readonly partyName: string | null;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
}

export interface PaymentsOverviewData {
  readonly totalInPaisa: number;
  readonly totalOutPaisa: number;
  readonly netPaisa: number;
  readonly accounts: readonly PaymentAccountSummary[];
  readonly records: readonly PaymentRecordItem[];
}
