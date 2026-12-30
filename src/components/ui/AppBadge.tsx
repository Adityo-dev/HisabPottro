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
      border: colors.positiveBorder,
    },
    warning: {
      bg: colors.warningSubtle,
      fg: colors.warning,
      border: colors.warningBorder,
    },
    negative: {
      bg: colors.negativeSubtle,
      fg: colors.negative,
      border: colors.negativeBorder,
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
          borderCurve: 'continuous',
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xxs,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {showDot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: active.fg, borderRadius: radius.xs },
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
