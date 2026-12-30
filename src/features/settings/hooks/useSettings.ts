import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { authQueryKeys } from '@/features/auth/hooks/useAuth';
import { queryKeys } from '@/lib/query/queryClient';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';

import { settingsRepository } from '../repository/settingsRepository';
import type {
  ChangeCredentialsInput,
  CreateShopInput,
  UpdateShopConfigInput,
  UpdateShopProfileInput,
} from '../types/settings.types';

export function useSettingsOverviewQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: queryKeys.settings(shopId),
    queryFn: () => settingsRepository.getSettingsOverview(shopId),
  });
}

export function useUpdateShopProfileMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId);

  return useMutation({
    mutationFn: (input: UpdateShopProfileInput) =>
      settingsRepository.updateShopProfile(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings(shopId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users(shopId) });
      void queryClient.invalidateQueries({ queryKey: authQueryKeys.demoAccounts });
      void queryClient.invalidateQueries({
        queryKey: authQueryKeys.sessionDetails(userId, shopId),
      });
    },
  });
}

export function useCreateShopMutation() {
  const queryClient = useQueryClient();
  const setShop = useSessionStore((s) => s.setShop);

  return useMutation({
    mutationFn: (input: CreateShopInput) => settingsRepository.createNewShop(input),
    onSuccess: (createdShop) => {
      setShop(createdShop.id);
      void queryClient.invalidateQueries();
    },
  });
}

export function useUpdateShopConfigMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useMutation({
    mutationFn: (input: UpdateShopConfigInput) =>
      settingsRepository.updateShopConfig(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings(shopId) });
      void queryClient.invalidateQueries({
        queryKey: ['shop-checkout-settings', shopId],
      });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

export function useChangeCredentialsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangeCredentialsInput) =>
      settingsRepository.changeAccountCredentials(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: authQueryKeys.demoAccounts });
    },
  });
}

export function useUpdateShopLocaleMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useMutation({
    mutationFn: (patch: {
      readonly appLocale?: AppLocale;
      readonly receiptLocale?: AppLocale;
    }) => settingsRepository.updateShopLocale(shopId, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings(shopId) });
    },
  });
}

export function useResetDemoDatabaseMutation() {
  const queryClient = useQueryClient();
  const setShop = useSessionStore((s) => s.setShop);

  return useMutation({
    mutationFn: () => settingsRepository.resetDemoDatabase(),
    onSuccess: () => {
      setShop(SEED_SHOPS[0]!.id);
      void queryClient.invalidateQueries();
    },
  });
}
