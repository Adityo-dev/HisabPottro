import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryKeys = {
  dashboard: (shopId: string, preset: string) =>
    ['dashboard', shopId, preset] as const,
  products: (shopId: string, filters?: Record<string, unknown>) =>
    ['products', shopId, filters ?? {}] as const,
  productDetail: (productId: string) => ['product', productId] as const,
  categories: (shopId: string) => ['categories', shopId] as const,
  brands: (shopId: string) => ['brands', shopId] as const,
  inventory: (shopId: string, filters?: Record<string, unknown>) =>
    ['inventory', shopId, filters ?? {}] as const,
  sales: (shopId: string, filters?: Record<string, unknown>) =>
    ['sales', shopId, filters ?? {}] as const,
  saleDetail: (saleId: string) => ['sale', saleId] as const,
  purchases: (shopId: string, filters?: Record<string, unknown>) =>
    ['purchases', shopId, filters ?? {}] as const,
  customers: (shopId: string, query?: string) =>
    ['customers', shopId, query ?? ''] as const,
  customerDetail: (customerId: string) => ['customer', customerId] as const,
  suppliers: (shopId: string, query?: string) =>
    ['suppliers', shopId, query ?? ''] as const,
  supplierDetail: (supplierId: string) => ['supplier', supplierId] as const,
  expenses: (shopId: string, filters?: Record<string, unknown>) =>
    ['expenses', shopId, filters ?? {}] as const,
  cashbook: (shopId: string, filters?: Record<string, unknown>) =>
    ['cashbook', shopId, filters ?? {}] as const,
  reports: (shopId: string, reportType: string, range: string) =>
    ['reports', shopId, reportType, range] as const,
  users: (shopId: string) => ['users', shopId] as const,
  notifications: (shopId: string) => ['notifications', shopId] as const,
  settings: (shopId: string) => ['settings', shopId] as const,
} as const;
