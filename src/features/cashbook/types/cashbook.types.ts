import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import type { CashbookEntryType } from '@/lib/types/common.types';

export interface CashbookAccountBalance {
  readonly method: PaymentMethodCode;
  readonly label: string;
  readonly balancePaisa: number;
}

export interface CashbookEntryItem {
  readonly id: string;
  readonly entryType: CashbookEntryType;
  readonly paymentMethod: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly categoryLabel: string;
  readonly referenceType: string | null;
  readonly referenceId: string | null;
  readonly note: string | null;
  readonly entryAt: string;
}

export interface CashbookOverviewData {
  readonly preset: DashboardDatePreset;
  readonly openingBalancePaisa: number;
  readonly cashInPaisa: number;
  readonly cashOutPaisa: number;
  readonly netPeriodPaisa: number;
  readonly closingBalancePaisa: number;
  readonly accounts: readonly CashbookAccountBalance[];
  readonly entries: readonly CashbookEntryItem[];
}

export interface CreateCashEntryInput {
  readonly entryType: CashbookEntryType;
  readonly paymentMethod: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly categoryLabel: string;
  readonly note: string | null;
}
