import { Stack } from 'expo-router';
import React from 'react';

import { useAppTheme } from '@/lib/theme';

export default function InventoryStackLayout() {
  const { colors } = useAppTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
