import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

export interface AppIconButtonProps {
  readonly icon: React.ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityLabel: string;
  readonly variant?: 'surface' | 'ghost' | 'accent' | 'hero';
  readonly size?: number;
  readonly disabled?: boolean;
  readonly style?: ViewStyle;
  readonly testID?: string;
}

export function AppIconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size,
  disabled = false,
  style,
  testID,
}: AppIconButtonProps) {
  const { colors, layout, radius } = useAppTheme();
  const buttonSize = size ?? layout.controlHeightMd;

  const backgroundColor =
    variant === 'hero'
      ? colors.heroSurface
      : variant === 'accent'
        ? colors.accentMuted
        : variant === 'surface'
          ? colors.surface
          : 'transparent';

  const borderColor =
    variant === 'hero'
      ? colors.heroBorder
      : variant === 'surface'
        ? colors.borderStrong
        : 'transparent';

  const hasBorder = variant === 'surface' || variant === 'hero';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        {
          width: buttonSize,
          height: buttonSize,
          borderRadius: radius.sm,
          borderCurve: 'continuous',
          backgroundColor,
          borderColor,
          borderWidth: hasBorder ? 1 : 0,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
