import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { salesRepository } from '../repository/salesRepository';
import type { CreateSaleInput, ReturnSaleInput } from '../types/sales.types';

export function useShopCheckoutSettingsQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: ['shop-checkout-settings', shopId] as const,
    queryFn: () => salesRepository.getShopCheckoutSettings(shopId),
  });
}

export function usePosProductsQuery(params?: {
  search?: string;
  categoryId?: string | null;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: ['pos-products', shopId, params?.search ?? '', params?.categoryId ?? ''] as const,
    queryFn: () => salesRepository.getPosProducts(shopId, params),
  });
}

export function useSalesHistoryQuery(params?: {
  search?: string;
  filter?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: queryKeys.sales(shopId, {
      search: params?.search ?? '',
      filter: params?.filter ?? 'all',
    }),
    queryFn: () => salesRepository.getSalesHistory(shopId, params),
  });
}

export function useSaleDetailQuery(saleId: string) {
  return useQuery({
    queryKey: queryKeys.saleDetail(saleId),
    queryFn: () => salesRepository.getSaleById(saleId),
    enabled: Boolean(saleId),
  });
}

function useSalesInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (saleId?: string) => {
    void qc.invalidateQueries({ queryKey: ['sales', shopId] });
    void qc.invalidateQueries({ queryKey: ['pos-products', shopId] });
    void qc.invalidateQueries({ queryKey: ['purchase-products', shopId] });
    void qc.invalidateQueries({ queryKey: ['products', shopId] });
    void qc.invalidateQueries({ queryKey: ['product'] });
    void qc.invalidateQueries({ queryKey: ['inventory'] });
    void qc.invalidateQueries({ queryKey: ['customers', shopId] });
    void qc.invalidateQueries({ queryKey: ['customer'] });
    void qc.invalidateQueries({ queryKey: ['payments', shopId] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: ['reports', shopId] });
    void qc.invalidateQueries({ queryKey: ['notifications', shopId] });
    void qc.invalidateQueries({ queryKey: ['cashbook', shopId] });
    if (saleId) {
      void qc.invalidateQueries({ queryKey: queryKeys.saleDetail(saleId) });
    }
  };
}

export function useCreateSaleMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useSalesInvalidate();

  return useMutation({
    mutationFn: (input: CreateSaleInput) =>
      salesRepository.createSale(shopId, userId, input),
    onSuccess: (createdId) => {
      invalidate(createdId);
    },
  });
}

export function useCollectSaleInvoiceDueMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useSalesInvalidate();

  return useMutation({
    mutationFn: (params: {
      saleId: string;
      method: PaymentMethodCode;
      amountPaisa: number;
      note?: string | null;
    }) => salesRepository.collectSaleInvoiceDue(shopId, userId, params),
    onSuccess: (_, params) => {
      invalidate(params.saleId);
    },
  });
}

export function useReturnSaleMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useSalesInvalidate();

  return useMutation({
    mutationFn: (input: ReturnSaleInput) =>
      salesRepository.returnSale(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.saleId);
    },
  });
}
