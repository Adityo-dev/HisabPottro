import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface AppSwitchProps {
  readonly label?: string;
  readonly description?: string;
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
  readonly disabled?: boolean;
}

export function AppSwitch({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
}: AppSwitchProps) {
  const { colors, radius, spacing } = useAppTheme();

  const trackBg = value ? colors.primaryActionBg : colors.surfaceRaised;
  const trackBorder = value ? colors.primaryActionBg : colors.borderStrong;
  const thumbBg = value ? colors.primaryActionText : colors.textMuted;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[
        styles.row,
        {
          gap: spacing.md,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      {label ? (
        <View style={styles.textCol}>
          <AppText variant="body" weight="medium">
            {label}
          </AppText>
          {description ? (
            <AppText variant="caption" color="muted">
              {description}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.track,
          {
            backgroundColor: trackBg,
            borderColor: trackBorder,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            padding: spacing.xxs,
            alignItems: value ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <View
          style={[
            styles.thumb,
            {
              backgroundColor: thumbBg,
              borderRadius: radius.sm,
              borderCurve: 'continuous',
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  track: {
    width: 48,
    height: 28,
    borderWidth: 1,
    justifyContent: 'center',
  },
  thumb: {
    width: 20,
    height: 20,
  },
});
