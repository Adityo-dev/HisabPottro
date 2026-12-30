import { Redirect, Tabs } from 'expo-router';
import React from 'react';

import { FloatingTabBar } from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';

export default function TabsLayout() {
  const isUnlocked = useSessionStore((state) => state.isUnlocked);
  const currentUserId = useSessionStore((state) => state.currentUserId);
  const { t } = useTranslation();

  if (!isUnlocked || !currentUserId) {
    return <Redirect href={ROUTES.auth.login} />;
  }

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('nav.dashboard') }} />
      <Tabs.Screen name="products/index" options={{ title: t('nav.products') }} />
      <Tabs.Screen name="sales/index" options={{ title: t('nav.sales') }} />
      <Tabs.Screen name="parties/index" options={{ title: t('nav.parties') }} />
      <Tabs.Screen name="more/index" options={{ title: t('nav.more') }} />
    </Tabs>
  );
}
