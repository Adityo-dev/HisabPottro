import { Check } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface AppCheckboxProps {
  readonly checked: boolean;
  readonly onToggle: () => void;
  readonly label?: string;
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
}

export function AppCheckbox({
  checked,
  onToggle,
  label,
  disabled = false,
  accessibilityLabel,
}: AppCheckboxProps) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? label ?? 'নির্বাচন'}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onToggle}
      hitSlop={6}
      style={[
        styles.row,
        {
          gap: spacing.sm,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.box,
          {
            borderRadius: radius.sm,
            backgroundColor: checked ? colors.primaryActionBg : colors.surface,
            borderColor: checked ? colors.primaryActionBg : colors.borderStrong,
          },
        ]}
      >
        {checked ? (
          <Check
            size={14}
            strokeWidth={2.2}
            color={colors.primaryActionText}
          />
        ) : null}
      </View>
      {label ? (
        <AppText variant="body" color="primary">
          {label}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  box: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
