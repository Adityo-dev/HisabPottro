import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { brandRepository } from '../repository/brandRepository';
import type { BrandFormValues } from '../types/brand.types';

export function useBrandsQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: queryKeys.brands(shopId),
    queryFn: () => brandRepository.list(shopId),
  });
}

export function useCreateBrandMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (values: BrandFormValues) =>
      brandRepository.create(shopId, values),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.brands(shopId) });
    },
  });
}

export function useUpdateBrandMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: { id: string; values: BrandFormValues }) =>
      brandRepository.update(params.id, params.values),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.brands(shopId) });
      void qc.invalidateQueries({ queryKey: ['products', shopId] });
    },
  });
}

export function useDeleteBrandMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brandRepository.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.brands(shopId) });
    },
  });
}
