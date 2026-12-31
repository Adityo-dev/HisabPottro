import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authQueryKeys } from '@/features/auth/hooks/useAuth';
import { biText } from '@/lib/i18n';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { userRepository } from '../repository/userRepository';
import type { CreateMemberInput, UpdateMemberInput } from '../types/user.types';

export function useTeamOverviewQuery() {
  const shopId = useSessionStore((s) => s.currentShopId);
  return useQuery({
    queryKey: queryKeys.users(shopId ?? 'none'),
    queryFn: () => {
      if (!shopId) {
        return { members: [], shops: [] };
      }
      return userRepository.getTeamOverview(shopId);
    },
    enabled: Boolean(shopId),
  });
}

export function useMemberDetailQuery(memberId: string | null) {
  return useQuery({
    queryKey: ['users', 'detail', memberId ?? 'none'] as const,
    queryFn: () => (memberId ? userRepository.getMemberDetail(memberId) : null),
    enabled: Boolean(memberId),
  });
}

export function useCreateMemberMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId);

  return useMutation({
    mutationFn: (input: Omit<CreateMemberInput, 'shopId'>) => {
      if (!shopId) {
        throw new Error(biText('দোকান নির্বাচন করা নেই', 'No shop selected'));
      }
      return userRepository.createMember({ ...input, shopId });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users(shopId ?? 'none') });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId ?? 'none'] });
    },
  });
}

export function useUpdateMemberMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId);
  const currentUserId = useSessionStore((s) => s.currentUserId);

  return useMutation({
    mutationFn: (input: UpdateMemberInput) =>
      userRepository.updateMember(input, currentUserId),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users(shopId ?? 'none') });
      void queryClient.invalidateQueries({
        queryKey: ['users', 'detail', variables.id],
      });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId ?? 'none'] });
      void queryClient.invalidateQueries({
        queryKey: authQueryKeys.sessionDetails(currentUserId, shopId),
      });
    },
  });
}

export function useSoftDeleteMemberMutation() {
  const queryClient = useQueryClient();
  const shopId = useSessionStore((s) => s.currentShopId);
  const currentUserId = useSessionStore((s) => s.currentUserId);

  return useMutation({
    mutationFn: (memberId: string) =>
      userRepository.softDeleteMember(memberId, currentUserId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users(shopId ?? 'none') });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs', shopId ?? 'none'] });
    },
  });
}
