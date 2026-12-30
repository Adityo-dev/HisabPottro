import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';
import { getElevation } from '@/lib/theme/shadows';

export interface AppCardProps {
  readonly children: React.ReactNode;
  readonly variant?: 'default' | 'raised';
  readonly padding?: 'none' | 'sm' | 'md' | 'lg';
  readonly onPress?: () => void;
  readonly style?: ViewStyle;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export function AppCard({
  children,
  variant = 'default',
  padding = 'md',
  onPress,
  style,
  accessibilityLabel,
  testID,
}: AppCardProps) {
  const { colors, radius, spacing } = useAppTheme();

  const paddingValue =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? spacing.md
        : padding === 'lg'
          ? spacing.xl
          : spacing.lg;

  const cardStyle: ViewStyle[] = [
    styles.base,
    {
      backgroundColor: variant === 'raised' ? colors.surfaceRaised : colors.surface,
      borderColor: colors.border,
      borderRadius: radius.md,
      borderCurve: 'continuous',
      padding: paddingValue,
    },
    variant === 'default' ? getElevation(colors.isDark, 'card') : {},
    style ?? {},
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [
          ...cardStyle,
          pressed ? { opacity: 0.9 } : undefined,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={cardStyle}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
  },
});
