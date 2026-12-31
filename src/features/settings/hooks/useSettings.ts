import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
  const shopId = useSessionStore((s) => s.currentShopId);
  return useQuery({
    queryKey: queryKeys.settings(shopId ?? 'none'),
    queryFn: () => {
      if (!shopId) {
        throw new Error('No active shop');
      }
      return settingsRepository.getSettingsOverview(shopId);
    },
    enabled: Boolean(shopId),
  });
}

export function useAuditLogsQuery(enabled: boolean) {
  const shopId = useSessionStore((s) => s.currentShopId);
  return useQuery({
    queryKey: ['audit-logs', shopId ?? 'none'] as const,
    queryFn: () => settingsRepository.getAuditLogs(1, 30),
    enabled: Boolean(shopId && enabled),
  });
}

export function useUpdateShopProfileMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? 'none';
  const userId = useSessionStore((s) => s.currentUserId);

  return useMutation({
    mutationFn: (input: UpdateShopProfileInput) =>
      settingsRepository.updateShopProfile(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings(shopId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users(shopId) });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId] });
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
  const shopId = useSessionStore((s) => s.currentShopId) ?? 'none';

  return useMutation({
    mutationFn: (input: UpdateShopConfigInput) =>
      settingsRepository.updateShopConfig(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings(shopId) });
      void queryClient.invalidateQueries({
        queryKey: ['shop-checkout-settings', shopId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['voice-capabilities', shopId],
      });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId] });
    },
  });
}

export function useChangeCredentialsMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? 'none';
  return useMutation({
    mutationFn: (input: ChangeCredentialsInput) =>
      settingsRepository.changeAccountCredentials(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId] });
    },
  });
}

export function useUpdateShopLocaleMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId) ?? 'none';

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

  return useMutation({
    mutationFn: () => settingsRepository.resetDemoDatabase(),
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
}
