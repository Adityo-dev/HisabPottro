import { httpClient } from '@/lib/api/httpClient';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { biText } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid } from '@/lib/utils/ids';

import type {
  ExpenseCategoryItem,
  ExpenseItem,
  ExpensesOverviewData,
  SaveExpenseInput,
} from '../types/expense.types';

interface BackendExpenseCategoryDto {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly totalAmountPaisa?: number;
  readonly expenseCount?: number;
}

interface BackendExpenseDto {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly categoryName?: string;
  readonly category?: { readonly id: string; readonly name: string } | null;
  readonly title: string;
  readonly amountPaisa: number;
  readonly paymentMethod: PaymentMethodCode;
  readonly note: string | null;
  readonly spentAt: string;
}

interface BackendExpensesOverviewDto {
  readonly preset: DashboardDatePreset;
  readonly totalAmountPaisa: number;
  readonly expenseCount: number;
  readonly topCategoryName: string | null;
  readonly topCategoryAmountPaisa: number;
  readonly categories: readonly BackendExpenseCategoryDto[];
  readonly items: readonly BackendExpenseDto[];
}

function mapCategory(dto: BackendExpenseCategoryDto): ExpenseCategoryItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    name: dto.name,
    totalAmountPaisa: Math.round(dto.totalAmountPaisa ?? 0),
    expenseCount: Number(dto.expenseCount ?? 0),
  };
}

function mapExpense(dto: BackendExpenseDto): ExpenseItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName ?? dto.category?.name ?? 'অন্যান্য খরচ',
    title: dto.title,
    amountPaisa: Math.round(dto.amountPaisa),
    paymentMethod: dto.paymentMethod,
    note: dto.note ?? null,
    spentAt: dto.spentAt,
  };
}

export const expenseRepository = {
  async getExpenseCategories(
    _shopId: string,
    preset?: DashboardDatePreset
  ): Promise<readonly ExpenseCategoryItem[]> {
    const categories = await httpClient.get<readonly BackendExpenseCategoryDto[]>(
      '/api/v1/expenses/categories',
      {
        query: preset ? { preset } : undefined,
      }
    );
    return categories.map(mapCategory);
  },

  async createCategory(_shopId: string, name: string): Promise<string> {
    const created = await httpClient.post<BackendExpenseCategoryDto>(
      '/api/v1/expenses/categories',
      { name: name.trim() }
    );
    return created.id;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await httpClient.delete(`/api/v1/expenses/categories/${categoryId}`);
  },

  async getExpensesOverview(
    _shopId: string,
    params?: {
      preset?: DashboardDatePreset;
      categoryId?: string | null;
      search?: string;
    }
  ): Promise<ExpensesOverviewData> {
    const rawSearch = params?.search?.trim();
    const search = rawSearch ? normalizeDigitsToEnglish(rawSearch) : undefined;
    const overview = await httpClient.get<BackendExpensesOverviewDto>(
      '/api/v1/expenses/overview',
      {
        query: {
          preset: params?.preset ?? 'month',
          categoryId: params?.categoryId || undefined,
          search,
        },
      }
    );

    return {
      preset: overview.preset,
      totalAmountPaisa: Math.round(overview.totalAmountPaisa),
      expenseCount: Number(overview.expenseCount),
      topCategoryName: overview.topCategoryName ?? null,
      topCategoryAmountPaisa: Math.round(overview.topCategoryAmountPaisa ?? 0),
      categories: overview.categories.map(mapCategory),
      items: overview.items.map(mapExpense),
    };
  },

  async createExpense(
    _shopId: string,
    _userId: string,
    input: SaveExpenseInput
  ): Promise<string> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'খরচের পরিমাণ ০-এর বেশি হতে হবে',
          'Expense amount must be greater than 0'
        )
      );
    }

    const created = await httpClient.post<BackendExpenseDto>(
      '/api/v1/expenses',
      {
        categoryId: input.categoryId,
        title: input.title.trim(),
        amountPaisa: amount,
        paymentMethod: input.paymentMethod,
        note: input.note?.trim() || null,
        ...(input.spentAt ? { spentAt: input.spentAt } : {}),
      },
      { idempotencyKey: createUuid() }
    );

    return created.id;
  },

  async updateExpense(
    expenseId: string,
    input: SaveExpenseInput
  ): Promise<void> {
    const amount = Math.round(input.amountPaisa);
    if (amount <= 0) {
      throw new Error(
        biText(
          'খরচের পরিমাণ ০-এর বেশি হতে হবে',
          'Expense amount must be greater than 0'
        )
      );
    }

    await httpClient.patch(`/api/v1/expenses/${expenseId}`, {
      categoryId: input.categoryId,
      title: input.title.trim(),
      amountPaisa: amount,
      paymentMethod: input.paymentMethod,
      note: input.note?.trim() || null,
      ...(input.spentAt ? { spentAt: input.spentAt } : {}),
    });
  },

  async deleteExpense(expenseId: string): Promise<void> {
    await httpClient.delete(`/api/v1/expenses/${expenseId}`);
  },
};
