import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/lib/theme';
import { sanitizeNumericInput, type NumericSanitizeOptions } from '@/lib/utils/digits';

import { AppText } from './AppText';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  readonly label?: string;
  readonly helperText?: string;
  readonly errorText?: string;
  readonly leftSlot?: React.ReactNode;
  readonly rightSlot?: React.ReactNode;
  readonly numericMode?: NumericSanitizeOptions;
  readonly containerStyle?: ViewStyle;
}

export function AppInput({
  label,
  helperText,
  errorText,
  leftSlot,
  rightSlot,
  numericMode,
  onChangeText,
  editable = true,
  containerStyle,
  multiline = false,
  ...rest
}: AppInputProps) {
  const { colors, layout, radius, spacing, typography } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const handleChangeText = (text: string) => {
    if (!onChangeText) return;
    if (numericMode) {
      onChangeText(sanitizeNumericInput(text, numericMode));
      return;
    }
    onChangeText(text);
  };

  const borderColor = errorText
    ? colors.negative
    : focused
      ? colors.accent
      : colors.borderStrong;

  return (
    <View style={[styles.wrapper, { gap: spacing.xs }, containerStyle]}>
      {label ? (
        <AppText variant="secondary" color="secondary" weight="medium">
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          {
            minHeight: multiline ? 88 : layout.controlHeightMd,
            backgroundColor: editable ? colors.surface : colors.surfaceRaised,
            borderColor,
            borderWidth: focused || errorText ? 1.5 : 1,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
          multiline && [styles.multilineField, { paddingVertical: spacing.md }],
        ]}
      >
        {leftSlot ? <View style={styles.slot}>{leftSlot}</View> : null}
        <TextInput
          editable={editable}
          multiline={multiline}
          onChangeText={handleChangeText}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          style={[
            typography.body,
            styles.input,
            { color: colors.textPrimary },
            numericMode ? styles.tabular : undefined,
            multiline && styles.multilineInput,
          ]}
          {...rest}
        />
        {rightSlot ? <View style={styles.slot}>{rightSlot}</View> : null}
      </View>

      {errorText ? (
        <AppText variant="caption" color="negative">
          {errorText}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="muted">
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  multilineField: {
    alignItems: 'flex-start',
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  slot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
