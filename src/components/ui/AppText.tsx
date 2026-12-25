import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';
import type { TextVariant } from '@/lib/theme/typography';

export type TextColorRole =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'positive'
  | 'warning'
  | 'negative'
  | 'onAccent';

export interface AppTextProps extends TextProps {
  readonly variant?: TextVariant;
  readonly color?: TextColorRole;
  readonly weight?: 'regular' | 'medium' | 'semibold';
  readonly tabular?: boolean;
  readonly align?: TextStyle['textAlign'];
}

export function AppText({
  variant = 'body',
  color = 'primary',
  weight,
  tabular = false,
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors, typography, fontWeights } = useAppTheme();

  const colorMap: Record<TextColorRole, string> = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
    accent: colors.accentText,
    positive: colors.positive,
    warning: colors.warning,
    negative: colors.negative,
    onAccent: colors.primaryActionText,
  };

  return (
    <Text
      style={[
        typography[variant],
        { color: colorMap[color] },
        weight ? { fontFamily: fontWeights[weight] } : undefined,
        tabular ? { fontVariant: ['tabular-nums'] } : undefined,
        align ? { textAlign: align } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
