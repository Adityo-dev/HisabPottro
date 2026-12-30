import { useQuery } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import type { PaymentMethodCode } from '@/lib/constants/app';
import { useSessionStore } from '@/lib/stores/session.store';

import { paymentRepository } from '../repository/paymentRepository';

export function usePaymentsOverviewQuery(params?: {
  direction?: 'all' | 'in' | 'out';
  method?: PaymentMethodCode | 'all';
  search?: string;
}) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: [
      'payments',
      shopId,
      params?.direction ?? 'all',
      params?.method ?? 'all',
      params?.search ?? '',
    ] as const,
    queryFn: () => paymentRepository.getPaymentsOverview(shopId, params),
  });
}
