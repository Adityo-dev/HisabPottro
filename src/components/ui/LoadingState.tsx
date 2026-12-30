import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export interface LoadingStateProps {
  readonly label?: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  const { colors, spacing } = useAppTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { padding: spacing.xxl, gap: spacing.md }]}>
      <ActivityIndicator size="small" color={colors.accentText} />
      <AppText variant="secondary" color="muted">
        {label ?? t('common.loading')}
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
