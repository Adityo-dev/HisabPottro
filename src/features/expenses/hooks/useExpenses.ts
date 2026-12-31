import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

import { expenseRepository } from '../repository/expenseRepository';
import type { SaveExpenseInput } from '../types/expense.types';

export function useExpensesOverviewQuery(params?: {
  preset?: DashboardDatePreset;
  categoryId?: string | null;
  search?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.expenses(shopId, {
      preset: params?.preset ?? 'month',
      categoryId: params?.categoryId ?? '',
      search: params?.search ?? '',
    }),
    queryFn: () => expenseRepository.getExpensesOverview(shopId, params),
  });
}

export function useExpenseCategoriesQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: ['expense-categories', shopId] as const,
    queryFn: () => expenseRepository.getExpenseCategories(shopId),
  });
}

function useExpenseInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['expenses', shopId] });
    void qc.invalidateQueries({ queryKey: ['expense-categories', shopId] });
    void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: ['reports', shopId] });
    void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
  };
}

export function useCreateExpenseMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useExpenseInvalidate();

  return useMutation({
    mutationFn: (input: SaveExpenseInput) =>
      expenseRepository.createExpense(shopId, userId, input),
    onSuccess: invalidate,
  });
}

export function useUpdateExpenseMutation() {
  const invalidate = useExpenseInvalidate();

  return useMutation({
    mutationFn: (params: { id: string; input: SaveExpenseInput }) =>
      expenseRepository.updateExpense(params.id, params.input),
    onSuccess: invalidate,
  });
}

export function useDeleteExpenseMutation() {
  const invalidate = useExpenseInvalidate();

  return useMutation({
    mutationFn: (id: string) => expenseRepository.deleteExpense(id),
    onSuccess: invalidate,
  });
}

export function useCreateExpenseCategoryMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const invalidate = useExpenseInvalidate();

  return useMutation({
    mutationFn: (name: string) => expenseRepository.createCategory(shopId, name),
    onSuccess: invalidate,
  });
}

export function useDeleteExpenseCategoryMutation() {
  const invalidate = useExpenseInvalidate();

  return useMutation({
    mutationFn: (categoryId: string) =>
      expenseRepository.deleteCategory(categoryId),
    onSuccess: invalidate,
  });
}
