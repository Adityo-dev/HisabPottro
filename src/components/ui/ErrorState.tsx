import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { AppButton } from './AppButton';
import { AppText } from './AppText';

export interface ErrorStateProps {
  readonly title?: string;
  readonly description?: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
}

export function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
}: ErrorStateProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { t, bi } = useTranslation();

  return (
    <View style={[styles.container, { padding: spacing.xxl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: colors.negativeSubtle,
            borderRadius: radius.md,
          },
        ]}
      >
        <AlertTriangle size={20} strokeWidth={1.5} color={colors.negative} />
      </View>
      <View style={[styles.copy, { gap: spacing.xs }]}>
        <AppText variant="subhead" align="center">
          {title ?? t('common.errorTitle')}
        </AppText>
        <AppText variant="secondary" color="muted" align="center">
          {description ?? bi('অনুগ্রহ করে আবার চেষ্টা করুন।', 'Please try again.')}
        </AppText>
      </View>
      {onRetry ? (
        <AppButton
          label={retryLabel ?? t('common.retry')}
          variant="secondary"
          size="sm"
          onPress={onRetry}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    maxWidth: 280,
  },
});
