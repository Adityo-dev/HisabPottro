import { Redirect, Tabs } from 'expo-router';
import React from 'react';

import { FloatingTabBar } from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useSessionStore } from '@/lib/stores/session.store';

export default function TabsLayout() {
  const isUnlocked = useSessionStore((state) => state.isUnlocked);
  const currentUserId = useSessionStore((state) => state.currentUserId);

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
      <Tabs.Screen name="index" options={{ title: 'ড্যাশবোর্ড' }} />
      <Tabs.Screen name="products/index" options={{ title: 'পণ্য' }} />
      <Tabs.Screen name="sales/index" options={{ title: 'বিক্রি' }} />
      <Tabs.Screen name="parties/index" options={{ title: 'বাকি-খাতা' }} />
      <Tabs.Screen name="more/index" options={{ title: 'আরও' }} />
    </Tabs>
  );
}
