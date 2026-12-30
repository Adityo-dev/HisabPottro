import { useQuery } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useSessionStore } from '@/lib/stores/session.store';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';

import { dashboardRepository } from '../repository/dashboardRepository';

export function useDashboardQuery(datePreset: DashboardDatePreset) {
  const currentShopId = useSessionStore((state) => state.currentShopId);
  const effectiveShopId = currentShopId ?? SEED_SHOPS[0]!.id;

  return useQuery({
    queryKey: queryKeys.dashboard(effectiveShopId, datePreset),
    queryFn: () => dashboardRepository.getSummary(effectiveShopId, datePreset),
  });
}
