import { Redirect } from 'expo-router';
import React from 'react';

import { ROUTES } from '@/lib/constants/routes';
import { useSessionStore } from '@/lib/stores/session.store';

export default function IndexRoute() {
  const isUnlocked = useSessionStore((state) => state.isUnlocked);
  const currentUserId = useSessionStore((state) => state.currentUserId);

  if (isUnlocked && currentUserId) {
    return <Redirect href={ROUTES.tabs.dashboard} />;
  }

  return <Redirect href={ROUTES.auth.login} />;
}
