import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';

import { productRepository } from '../repository/productRepository';
import type {
  BulkPriceUpdateInput,
  CreateProductInput,
  CreateVariantInput,
  CsvProductImportRow,
  ProductFilterParams,
} from '../types/product.types';

export function useInfiniteProductsQuery(
  filters: Omit<ProductFilterParams, 'page'>
) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useInfiniteQuery({
    queryKey: queryKeys.products(shopId, filters as Record<string, unknown>),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      productRepository.getProductsPage(shopId, {
        ...filters,
        page: pageParam,
        pageSize: filters.pageSize ?? 20,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  });
}

export function useProductDetailQuery(productId: string) {
  return useQuery({
    queryKey: queryKeys.productDetail(productId),
    queryFn: () => productRepository.getProductById(productId),
    enabled: Boolean(productId),
  });
}

function useProductMutationInvalidate() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const qc = useQueryClient();
  return (productId?: string) => {
    void qc.invalidateQueries({ queryKey: ['products', shopId] });
    void qc.invalidateQueries({ queryKey: ['inventory'] });
    void qc.invalidateQueries({ queryKey: ['dashboard', shopId] });
    void qc.invalidateQueries({ queryKey: queryKeys.categories(shopId) });
    void qc.invalidateQueries({ queryKey: queryKeys.brands(shopId) });
    if (productId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.productDetail(productId),
      });
    }
  };
}

export function useCreateProductMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (input: CreateProductInput) =>
      productRepository.createProduct(shopId, userId, input),
    onSuccess: (createdId) => {
      invalidate(createdId);
    },
  });
}

export function useUpdateProductMutation() {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (params: { id: string; input: CreateProductInput }) =>
      productRepository.updateProduct(params.id, params.input),
    onSuccess: (_, params) => {
      invalidate(params.id);
    },
  });
}

export function useArchiveProductMutation() {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (params: { id: string; archived: boolean }) =>
      productRepository.archiveProduct(params.id, params.archived),
    onSuccess: (_, params) => {
      invalidate(params.id);
    },
  });
}

export function useAddVariantMutation(productId: string) {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (input: CreateVariantInput) =>
      productRepository.addVariant(productId, input),
    onSuccess: () => {
      invalidate(productId);
    },
  });
}

export function useDeleteVariantMutation(productId: string) {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (variantId: string) =>
      productRepository.deleteVariant(variantId),
    onSuccess: () => {
      invalidate(productId);
    },
  });
}

export function useBulkPriceUpdateMutation() {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (input: BulkPriceUpdateInput) =>
      productRepository.bulkUpdatePrices(input),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useBulkArchiveMutation() {
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (productIds: readonly string[]) =>
      productRepository.bulkArchive(productIds),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useImportProductsCsvMutation() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const userId = useSessionStore((s) => s.currentUserId) ?? SEED_USERS[0]!.id;
  const invalidate = useProductMutationInvalidate();

  return useMutation({
    mutationFn: (rows: readonly CsvProductImportRow[]) =>
      productRepository.importProductsCsv(shopId, userId, rows),
    onSuccess: () => {
      invalidate();
    },
  });
}
