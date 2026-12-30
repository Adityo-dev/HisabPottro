import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'tonalDark'
  | 'ghost'
  | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  readonly label: string;
  readonly onPress?: () => void;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly fullWidth?: boolean;
  readonly leftIcon?: React.ReactNode;
  readonly rightIcon?: React.ReactNode;
  readonly style?: ViewStyle;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

const PRESS_EASING = Easing.bezier(0.22, 1, 0.36, 1);

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
  testID,
}: AppButtonProps) {
  const { colors, layout, radius, spacing } = useAppTheme();
  const scale = useSharedValue(1);
  const isDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const heightMap: Record<ButtonSize, number> = {
    sm: layout.controlHeightSm,
    md: layout.controlHeightMd,
    lg: layout.controlHeightLg,
  };

  const paddingHorizontalMap: Record<ButtonSize, number> = {
    sm: spacing.md,
    md: spacing.lg,
    lg: spacing.xl,
  };

  const bgMap: Record<ButtonVariant, string> = {
    primary: colors.primaryActionBg,
    secondary: colors.surfaceRaised,
    accent: colors.heroAccent,
    tonalDark: colors.heroSurface,
    ghost: 'transparent',
    danger: colors.dangerActionBg,
  };

  const borderMap: Record<ButtonVariant, string> = {
    primary: 'transparent',
    secondary: colors.borderStrong,
    accent: 'transparent',
    tonalDark: colors.heroBorder,
    ghost: 'transparent',
    danger: 'transparent',
  };

  const textColorMap: Record<ButtonVariant, string> = {
    primary: colors.primaryActionText,
    secondary: colors.textPrimary,
    accent: colors.heroAccentText,
    tonalDark: colors.heroText,
    ghost: colors.accentText,
    danger: colors.dangerActionText,
  };

  return (
    <Animated.View style={[fullWidth && styles.fullWidth, animatedStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={() => {
          scale.set(withTiming(0.98, { duration: 120, easing: PRESS_EASING }));
        }}
        onPressOut={() => {
          scale.set(withTiming(1, { duration: 140, easing: PRESS_EASING }));
        }}
        testID={testID}
        style={({ pressed }) => [
          styles.base,
          {
            minHeight: heightMap[size],
            paddingHorizontal: paddingHorizontalMap[size],
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            backgroundColor: bgMap[variant],
            borderColor: borderMap[variant],
            borderWidth:
              variant === 'secondary' || variant === 'tonalDark' ? 1 : 0,
            opacity: isDisabled
              ? colors.isDark
                ? 0.64
                : 0.52
              : pressed
                ? 0.92
                : 1,
          },
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColorMap[variant]} />
        ) : (
          <View style={[styles.content, { gap: spacing.sm }]}>
            {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
            <AppText
              variant={size === 'sm' ? 'secondary' : 'body'}
              weight="medium"
              numberOfLines={1}
              style={{ color: textColorMap[variant] }}
            >
              {label}
            </AppText>
            {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
