import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

export interface AppDividerProps {
  readonly verticalGap?: 'none' | 'sm' | 'md';
  readonly style?: ViewStyle;
}

export function AppDivider({ verticalGap = 'none', style }: AppDividerProps) {
  const { colors, spacing } = useAppTheme();

  const marginVertical =
    verticalGap === 'none' ? 0 : verticalGap === 'sm' ? spacing.sm : spacing.md;

  return (
    <View
      style={[
        styles.line,
        { backgroundColor: colors.border, marginVertical },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
});
