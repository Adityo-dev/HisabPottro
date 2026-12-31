import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { supplierRepository } from '../repository/supplierRepository';
import type { PaySupplierInput, SaveSupplierInput } from '../types/supplier.types';

export function useSuppliersQuery(params?: {
  search?: string;
  payableOnly?: boolean;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: [
      'suppliers',
      shopId,
      params?.search ?? '',
      params?.payableOnly ? 'payable' : 'all',
    ] as const,
    queryFn: () => supplierRepository.getSuppliers(shopId, params),
  });
}

export function useSupplierDetailQuery(supplierId: string) {
  return useQuery({
    queryKey: queryKeys.supplierDetail(supplierId),
    queryFn: () => supplierRepository.getSupplierById(supplierId),
    enabled: Boolean(supplierId),
  });
}

function useSupplierInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (supplierId?: string) => {
    void qc.invalidateQueries({ queryKey: ['suppliers', shopId] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: ['reports', shopId] });
    void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
    void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
    void qc.invalidateQueries({ queryKey: ['payments', shopId] });
    if (supplierId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.supplierDetail(supplierId),
      });
    }
  };
}

export function useCreateSupplierMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const invalidate = useSupplierInvalidate();

  return useMutation({
    mutationFn: (input: SaveSupplierInput) =>
      supplierRepository.createSupplier(shopId, input),
    onSuccess: (createdId) => {
      invalidate(createdId);
    },
  });
}

export function useUpdateSupplierMutation() {
  const invalidate = useSupplierInvalidate();

  return useMutation({
    mutationFn: (params: { id: string; input: SaveSupplierInput }) =>
      supplierRepository.updateSupplier(params.id, params.input),
    onSuccess: (_, params) => {
      invalidate(params.id);
    },
  });
}

export function usePaySupplierMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useSupplierInvalidate();

  return useMutation({
    mutationFn: (input: PaySupplierInput) =>
      supplierRepository.paySupplier(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.supplierId);
    },
  });
}
