import { useQuery } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

import { reportsRepository } from '../repository/reportsRepository';

export function useReportsOverviewQuery(preset: DashboardDatePreset) {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.reports(shopId, 'overview', preset),
    queryFn: () => reportsRepository.getReportsOverview(shopId, preset),
  });
}
