import { useQuery } from '@tanstack/react-query';

import { SEED_SHOPS } from '@/data/authSeed';
import { queryKeys } from '@/lib/query/queryClient';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { useSessionStore } from '@/lib/stores/session.store';

import { notificationRepository } from '../repository/notificationRepository';

export function useNotificationsQuery() {
  const shopId = useSessionStore((s) => s.currentShopId) ?? SEED_SHOPS[0]!.id;
  const preferences = useNotificationStore((s) => s.preferences);

  return useQuery({
    queryKey: [
      ...queryKeys.notifications(shopId),
      preferences.lowStockEnabled,
      preferences.expiryEnabled,
      preferences.dueReminderEnabled,
      preferences.paymentAlertEnabled,
    ] as const,
    queryFn: () => notificationRepository.getNotifications(shopId, preferences),
  });
}
