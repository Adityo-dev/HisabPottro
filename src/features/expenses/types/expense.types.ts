import type { PaymentMethodCode } from '@/lib/constants/app';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

export interface ExpenseCategoryItem {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly totalAmountPaisa: number;
  readonly expenseCount: number;
}

export interface ExpenseItem {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly title: string;
  readonly amountPaisa: number;
  readonly paymentMethod: PaymentMethodCode;
  readonly note: string | null;
  readonly spentAt: string;
}

export interface ExpensesOverviewData {
  readonly preset: DashboardDatePreset;
  readonly totalAmountPaisa: number;
  readonly expenseCount: number;
  readonly topCategoryName: string | null;
  readonly topCategoryAmountPaisa: number;
  readonly categories: readonly ExpenseCategoryItem[];
  readonly items: readonly ExpenseItem[];
}

export interface SaveExpenseInput {
  readonly categoryId: string;
  readonly title: string;
  readonly amountPaisa: number;
  readonly paymentMethod: PaymentMethodCode;
  readonly note: string | null;
  readonly spentAt?: string;
}
