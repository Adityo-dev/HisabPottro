import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { purchaseRepository } from '../repository/purchaseRepository';
import type {
  CreatePurchaseInput,
  ReturnPurchaseInput,
} from '../types/purchase.types';

export function usePurchaseProductsQuery(search?: string) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: ['purchase-products', shopId, search ?? ''] as const,
    queryFn: () => purchaseRepository.getPurchaseProducts(shopId, search),
  });
}

export function usePurchasesHistoryQuery(params?: {
  search?: string;
  filter?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: queryKeys.purchases(shopId, {
      search: params?.search ?? '',
      filter: params?.filter ?? 'all',
    }),
    queryFn: () => purchaseRepository.getPurchasesHistory(shopId, params),
  });
}

export function usePurchaseDetailQuery(purchaseId: string) {
  return useQuery({
    queryKey: ['purchase', purchaseId] as const,
    queryFn: () => purchaseRepository.getPurchaseById(purchaseId),
    enabled: Boolean(purchaseId),
  });
}

function usePurchaseInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (purchaseId?: string) => {
    void qc.invalidateQueries({ queryKey: ['purchases', shopId] });
    void qc.invalidateQueries({ queryKey: ['purchase-products', shopId] });
    void qc.invalidateQueries({ queryKey: ['pos-products', shopId] });
    void qc.invalidateQueries({ queryKey: ['products', shopId] });
    void qc.invalidateQueries({ queryKey: ['product'] });
    void qc.invalidateQueries({ queryKey: ['inventory'] });
    void qc.invalidateQueries({ queryKey: ['suppliers', shopId] });
    void qc.invalidateQueries({ queryKey: ['supplier'] });
    void qc.invalidateQueries({ queryKey: ['payments', shopId] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: ['reports', shopId] });
    void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
    void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
    if (purchaseId) {
      void qc.invalidateQueries({ queryKey: ['purchase', purchaseId] });
    }
  };
}

export function useCreatePurchaseMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = usePurchaseInvalidate();

  return useMutation({
    mutationFn: (input: CreatePurchaseInput) =>
      purchaseRepository.createPurchase(shopId, userId, input),
    onSuccess: (createdId) => {
      invalidate(createdId);
    },
  });
}

export function usePayPurchaseInvoiceDueMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = usePurchaseInvalidate();

  return useMutation({
    mutationFn: (params: {
      purchaseId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }) => purchaseRepository.payPurchaseInvoiceDue(shopId, userId, params),
    onSuccess: (_, params) => {
      invalidate(params.purchaseId);
    },
  });
}

export function useReturnPurchaseMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = usePurchaseInvalidate();

  return useMutation({
    mutationFn: (input: ReturnPurchaseInput) =>
      purchaseRepository.returnPurchase(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.purchaseId);
    },
  });
}
