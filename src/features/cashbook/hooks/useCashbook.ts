import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

import { cashbookRepository } from '../repository/cashbookRepository';
import type { CreateCashEntryInput } from '../types/cashbook.types';

export function useCashbookOverviewQuery(params?: {
  preset?: DashboardDatePreset;
  typeFilter?: 'all' | 'in' | 'out';
  method?: PaymentMethodCode | 'all';
  search?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.cashbook(shopId, {
      preset: params?.preset ?? 'today',
      typeFilter: params?.typeFilter ?? 'all',
      method: params?.method ?? 'all',
      search: params?.search ?? '',
    }),
    queryFn: () => cashbookRepository.getCashbookOverview(shopId, params),
  });
}

export function useCreateCashEntryMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCashEntryInput) =>
      cashbookRepository.createCashEntry(shopId, userId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
      void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
      void qc.invalidateQueries({ queryKey: ['reports', shopId] });
      void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
    },
  });
}
