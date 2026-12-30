import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { inventoryRepository } from '../repository/inventoryRepository';
import type {
  InventoryFilterStatus,
  StockAdjustmentInput,
  StockTransferInput,
} from '../types/inventory.types';

export function useInventoryOverviewQuery(params?: {
  search?: string;
  filter?: InventoryFilterStatus;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.inventory(shopId, {
      view: 'overview',
      search: params?.search ?? '',
      filter: params?.filter ?? 'all',
    }),
    queryFn: () => inventoryRepository.getInventoryOverview(shopId, params),
  });
}

export function useInventoryMovementsQuery(params?: {
  productId?: string;
  movementFilter?: string;
  search?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.inventory(shopId, {
      view: 'movements',
      productId: params?.productId ?? '',
      movementFilter: params?.movementFilter ?? 'all',
      search: params?.search ?? '',
    }),
    queryFn: () => inventoryRepository.getMovementHistory(shopId, params),
  });
}

export function useOtherShopsQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  return useQuery({
    queryKey: ['other-shops', shopId] as const,
    queryFn: () => inventoryRepository.getOtherShops(shopId),
  });
}

function useInventoryInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (productId?: string) => {
    void qc.invalidateQueries({ queryKey: ['inventory'] });
    void qc.invalidateQueries({ queryKey: ['products'] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    if (productId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.productDetail(productId),
      });
    }
  };
}

export function useStockAdjustmentMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useInventoryInvalidate();

  return useMutation({
    mutationFn: (input: StockAdjustmentInput) =>
      inventoryRepository.adjustStock(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.productId);
    },
  });
}

export function useStockTransferMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useInventoryInvalidate();

  return useMutation({
    mutationFn: (input: StockTransferInput) =>
      inventoryRepository.transferStock(shopId, userId, input),
    onSuccess: (_, input) => {
      invalidate(input.productId);
    },
  });
}
