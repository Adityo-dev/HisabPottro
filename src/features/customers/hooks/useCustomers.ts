import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { customerRepository } from '../repository/customerRepository';
import type {
  AddCustomerDueInput,
  CollectDueInput,
  SaveCustomerInput,
} from '../types/customer.types';

export function useCustomersQuery(params?: { search?: string; dueOnly?: boolean }) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: [
      'customers',
      shopId,
      params?.search ?? '',
      params?.dueOnly ? 'due' : 'all',
    ] as const,
    queryFn: () => customerRepository.getCustomers(shopId, params),
  });
}

export function useCustomerDetailQuery(customerId: string) {
  return useQuery({
    queryKey: queryKeys.customerDetail(customerId),
    queryFn: () => customerRepository.getCustomerById(customerId),
    enabled: Boolean(customerId),
  });
}

function useCustomerInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (customerId?: string) => {
    void qc.invalidateQueries({ queryKey: ['customers', shopId] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: ['reports', shopId] });
    void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
    void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
    void qc.invalidateQueries({ queryKey: ['payments', shopId] });
    if (customerId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.customerDetail(customerId),
      });
    }
  };
}

export function useCreateCustomerMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const invalidate = useCustomerInvalidate();

  return useMutation({
    mutationFn: (input: SaveCustomerInput) =>
      customerRepository.createCustomer(shopId, input),
    onSuccess: (createdId) => {
      invalidate(createdId);
    },
  });
}

export function useUpdateCustomerMutation() {
  const invalidate = useCustomerInvalidate();

  return useMutation({
    mutationFn: (params: { id: string; input: SaveCustomerInput }) =>
      customerRepository.updateCustomer(params.id, params.input),
    onSuccess: (_, params) => {
      invalidate(params.id);
    },
  });
}

export function useCollectDueMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useCustomerInvalidate();

  return useMutation({
    mutationFn: (input: CollectDueInput) =>
      customerRepository.collectDue(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.customerId);
    },
  });
}

export function useAddCustomerDueMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const invalidate = useCustomerInvalidate();

  return useMutation({
    mutationFn: (input: AddCustomerDueInput) =>
      customerRepository.addCustomerDue(shopId, input),
    onSuccess: (_, input) => {
      invalidate(input.customerId);
    },
  });
}
