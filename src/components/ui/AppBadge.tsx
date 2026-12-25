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

  const palette: Record<BadgeTone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surfaceRaised, fg: colors.textSecondary },
    accent: { bg: colors.accentMuted, fg: colors.accentText },
    positive: { bg: colors.positiveSubtle, fg: colors.positive },
    warning: { bg: colors.warningSubtle, fg: colors.warning },
    negative: { bg: colors.negativeSubtle, fg: colors.negative },
  };

  const active = palette[tone];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: active.bg,
          borderRadius: radius.sm,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {showDot ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: active.fg, borderRadius: radius.full },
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
  },
  dot: {
    width: 6,
    height: 6,
  },
});
