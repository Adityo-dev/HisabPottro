import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '@/lib/stores/session.store';

import { authRepository } from '../repository/authRepository';
import type {
  PasswordLoginInput,
  PinLoginInput,
  ResetPasswordInput,
} from '../types/auth.types';

export const authQueryKeys = {
  demoAccounts: ['auth', 'demo-accounts'] as const,
  sessionDetails: (userId: string | null, shopId: string | null) =>
    ['auth', 'session', userId ?? 'none', shopId ?? 'none'] as const,
};

export function useDemoAccountsQuery() {
  return useQuery({
    queryKey: authQueryKeys.demoAccounts,
    queryFn: () => authRepository.getDemoAccounts(),
  });
}

export function useActiveSessionQuery() {
  const currentUserId = useSessionStore((state) => state.currentUserId);
  const currentShopId = useSessionStore((state) => state.currentShopId);

  return useQuery({
    queryKey: authQueryKeys.sessionDetails(currentUserId, currentShopId),
    queryFn: async () => {
      if (!currentUserId || !currentShopId) {
        return null;
      }
      return authRepository.getSessionDetails(currentUserId, currentShopId);
    },
    enabled: Boolean(currentUserId && currentShopId),
  });
}

export function usePasswordLoginMutation() {
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (input: PasswordLoginInput) =>
      authRepository.loginWithPassword(input),
    onSuccess: (result) => {
      setSession(result.user.id, result.shop.id);
    },
  });
}

export function usePinLoginMutation() {
  const setSession = useSessionStore((state) => state.setSession);

  return useMutation({
    mutationFn: (input: PinLoginInput) => authRepository.loginWithPin(input),
    onSuccess: (result) => {
      setSession(result.user.id, result.shop.id);
    },
  });
}

export function useResetPasswordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ResetPasswordInput) =>
      authRepository.resetDemoPassword(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: authQueryKeys.demoAccounts,
      });
    },
  });
}
