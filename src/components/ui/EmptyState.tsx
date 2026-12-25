import { Inbox } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/lib/theme';

import { AppButton } from './AppButton';
import { AppText } from './AppText';

export interface EmptyStateProps {
  readonly title: string;
  readonly description?: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <View style={[styles.container, { padding: spacing.xxl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: colors.surfaceRaised,
            borderRadius: radius.lg,
            borderColor: colors.border,
          },
        ]}
      >
        {icon ?? <Inbox size={20} strokeWidth={1.5} color={colors.textMuted} />}
      </View>
      <View style={[styles.copy, { gap: spacing.xs }]}>
        <AppText variant="subhead" align="center">
          {title}
        </AppText>
        {description ? (
          <AppText variant="secondary" color="muted" align="center">
            {description}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} size="sm" />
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    maxWidth: 280,
    alignItems: 'center',
  },
});
