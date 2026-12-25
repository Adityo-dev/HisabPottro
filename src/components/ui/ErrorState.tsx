import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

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
  title = 'তথ্য লোড করা যায়নি',
  description = 'অনুগ্রহ করে আবার চেষ্টা করুন।',
  retryLabel = 'আবার চেষ্টা করুন',
  onRetry,
}: ErrorStateProps) {
  const { colors, radius, spacing } = useAppTheme();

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
          {title}
        </AppText>
        <AppText variant="secondary" color="muted" align="center">
          {description}
        </AppText>
      </View>
      {onRetry ? (
        <AppButton
          label={retryLabel}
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
    alignItems: 'center',
  },
});
