import { Delete } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

export interface PinKeypadProps {
  readonly pin: string;
  readonly onPinChange: (nextPin: string) => void;
  readonly onSubmit: () => void;
  readonly loading?: boolean;
  readonly errorText?: string;
}

const KEY_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'back'],
];

export function PinKeypad({
  pin,
  onPinChange,
  onSubmit,
  loading = false,
  errorText,
}: PinKeypadProps) {
  const { colors, radius, spacing } = useAppTheme();

  const handleKeyPress = (key: string) => {
    if (loading) return;
    if (key === 'clear') {
      onPinChange('');
      return;
    }
    if (key === 'back') {
      onPinChange(pin.slice(0, -1));
      return;
    }
    if (pin.length >= 4) return;
    onPinChange(`${pin}${key}`);
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.dotsRow, { gap: spacing.sm }]}>
        {[0, 1, 2, 3].map((slotIndex) => {
          const isFilled = slotIndex < pin.length;
          const isCurrent = slotIndex === pin.length;
          return (
            <View
              key={slotIndex}
              style={[
                styles.pinBox,
                {
                  borderRadius: radius.md,
                  backgroundColor: isFilled
                    ? colors.surfaceRaised
                    : colors.surface,
                  borderColor: errorText
                    ? colors.negative
                    : isCurrent
                      ? colors.accent
                      : colors.borderStrong,
                },
              ]}
            >
              <AppText variant="title" tabular>
                {isFilled ? '•' : ''}
              </AppText>
            </View>
          );
        })}
      </View>

      {errorText ? (
        <AppText variant="caption" color="negative" align="center">
          {errorText}
        </AppText>
      ) : null}

      <View style={[styles.grid, { gap: spacing.sm }]}>
        {KEY_ROWS.map((row, rowIndex) => (
          <View key={rowIndex} style={[styles.keyRow, { gap: spacing.sm }]}>
            {row.map((key) => {
              const isAction = key === 'clear' || key === 'back';
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={
                    key === 'clear'
                      ? 'সব মুছুন'
                      : key === 'back'
                        ? 'এক সংখ্যা মুছুন'
                        : toBengaliDigits(key)
                  }
                  disabled={loading}
                  onPress={() => handleKeyPress(key)}
                  style={({ pressed }) => [
                    styles.keyButton,
                    {
                      borderRadius: radius.md,
                      backgroundColor: isAction
                        ? colors.surfaceRaised
                        : colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  {key === 'back' ? (
                    <Delete
                      size={18}
                      strokeWidth={1.6}
                      color={colors.textSecondary}
                    />
                  ) : key === 'clear' ? (
                    <AppText variant="secondary" color="secondary" weight="medium">
                      মুছুন
                    </AppText>
                  ) : (
                    <AppText variant="title" weight="medium" tabular>
                      {toBengaliDigits(key)}
                    </AppText>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={loading || pin.length < 4}
        onPress={onSubmit}
        style={({ pressed }) => [
          styles.submitPinBtn,
          {
            borderRadius: radius.md,
            backgroundColor: colors.primaryActionBg,
            opacity: loading || pin.length < 4 ? 0.45 : pressed ? 0.9 : 1,
          },
        ]}
      >
        <AppText
          variant="body"
          weight="medium"
          style={{ color: colors.primaryActionText }}
        >
          {loading ? 'যাচাই করা হচ্ছে' : 'পিন দিয়ে প্রবেশ করুন'}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pinBox: {
    width: 52,
    height: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    width: '100%',
  },
  keyRow: {
    flexDirection: 'row',
  },
  keyButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitPinBtn: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
