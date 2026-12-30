import { Delete } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppButton, AppText } from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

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
  const { colors, layout, radius, spacing } = useAppTheme();
  const { t, bi, digits } = useTranslation();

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
                  height: layout.controlHeightLg,
                  borderRadius: radius.sm,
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
                      ? bi('সব মুছুন', 'Clear all')
                      : key === 'back'
                        ? bi('এক সংখ্যা মুছুন', 'Delete digit')
                        : digits(key)
                  }
                  disabled={loading}
                  onPress={() => handleKeyPress(key)}
                  style={({ pressed }) => [
                    styles.keyButton,
                    {
                      minHeight: layout.controlHeightLg,
                      borderRadius: radius.sm,
                      backgroundColor: isAction
                        ? colors.surfaceRaised
                        : colors.surface,
                      borderColor: colors.borderStrong,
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
                      {bi('মুছুন', 'Clear')}
                    </AppText>
                  ) : (
                    <AppText variant="title" weight="medium" tabular>
                      {digits(key)}
                    </AppText>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <AppButton
        label={
          loading
            ? bi('যাচাই করা হচ্ছে', 'Verifying...')
            : t('auth.pinSubmitButton')
        }
        variant="primary"
        size="lg"
        fullWidth
        loading={loading}
        disabled={pin.length < 4}
        onPress={onSubmit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pinBox: {
    flex: 1,
    maxWidth: 56,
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
