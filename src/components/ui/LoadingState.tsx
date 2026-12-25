import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export interface LoadingStateProps {
  readonly label?: string;
}

export function LoadingState({ label = 'লোড হচ্ছে' }: LoadingStateProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <View style={[styles.container, { padding: spacing.xxl, gap: spacing.md }]}>
      <ActivityIndicator size="small" color={colors.accentText} />
      <AppText variant="secondary" color="muted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
