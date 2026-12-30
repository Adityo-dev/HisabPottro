import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export type BadgeTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'negative';

export interface AppBadgeProps {
  readonly label: string;
  readonly tone?: BadgeTone;
  readonly showDot?: boolean;
  readonly style?: ViewStyle;
}

export function AppBadge({
  label,
  tone = 'neutral',
  showDot = true,
  style,
}: AppBadgeProps) {
  const { colors, radius, spacing } = useAppTheme();

  const palette: Record<BadgeTone, { bg: string; fg: string; border: string }> = {
    neutral: {
      bg: colors.surfaceRaised,
      fg: colors.textSecondary,
      border: colors.border,
    },
    accent: {
      bg: colors.accentMuted,
      fg: colors.accentText,
      border: colors.borderStrong,
    },
    positive: {
      bg: colors.positiveSubtle,
      fg: colors.positive,
      border: colors.isDark
        ? 'rgba(86, 194, 136, 0.28)'
        : 'rgba(21, 128, 61, 0.22)',
    },
    warning: {
      bg: colors.warningSubtle,
      fg: colors.warning,
      border: colors.isDark
        ? 'rgba(229, 165, 75, 0.28)'
        : 'rgba(180, 83, 9, 0.22)',
    },
    negative: {
      bg: colors.negativeSubtle,
      fg: colors.negative,
      border: colors.isDark
        ? 'rgba(240, 113, 117, 0.28)'
        : 'rgba(185, 28, 28, 0.22)',
    },
  };

  const active = palette[tone];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: active.bg,
          borderColor: active.border,
          borderRadius: radius.xs,
          paddingHorizontal: spacing.sm,
          paddingVertical: 3,
          gap: spacing.xs + 2,
        },
        style,
      ]}
    >
      {showDot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: active.fg, borderRadius: 1 },
          ]}
        />
      ) : null}
      <AppText variant="caption" weight="medium" style={{ color: active.fg }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 5,
    height: 5,
  },
});
