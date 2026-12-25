import React from 'react';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

export interface AppIconButtonProps {
  readonly icon: React.ReactNode;
  readonly onPress?: () => void;
  readonly accessibilityLabel: string;
  readonly variant?: 'surface' | 'ghost' | 'accent';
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
  size = 44,
  disabled = false,
  style,
  testID,
}: AppIconButtonProps) {
  const { colors, radius } = useAppTheme();

  const backgroundColor =
    variant === 'accent'
      ? colors.accentMuted
      : variant === 'surface'
        ? colors.surfaceRaised
        : 'transparent';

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
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor,
          borderColor: variant === 'surface' ? colors.border : 'transparent',
          borderWidth: variant === 'surface' ? 1 : 0,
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
