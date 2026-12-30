import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { categoryRepository } from '../repository/categoryRepository';
import type { CategoryFormValues } from '../types/category.types';

export function useCategoriesQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: queryKeys.categories(shopId),
    queryFn: () => categoryRepository.list(shopId),
  });
}

export function useCreateCategoryMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: CategoryFormValues) =>
      categoryRepository.create(shopId, values),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories(shopId) });
    },
  });
}

export function useUpdateCategoryMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { id: string; values: CategoryFormValues }) =>
      categoryRepository.update(params.id, params.values),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories(shopId) });
      void qc.invalidateQueries({ queryKey: ['products', shopId] });
    },
  });
}

export function useDeleteCategoryMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => categoryRepository.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories(shopId) });
    },
  });
}
