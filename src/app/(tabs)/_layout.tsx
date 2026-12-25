import { Tabs } from 'expo-router';
import React from 'react';

import { FloatingTabBar } from '@/components';

export default function TabsLayout() {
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
