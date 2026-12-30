import { Check, ChevronDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { AppBottomSheet } from './AppBottomSheet';
import { AppSearchInput } from './AppSearchInput';
import { AppText } from './AppText';

export interface SelectOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly subtitle?: string;
}

export interface AppSelectProps<T extends string = string> {
  readonly label?: string;
  readonly placeholder?: string;
  readonly value: T | null | undefined;
  readonly options: readonly SelectOption<T>[];
  readonly onChange: (value: T) => void;
  readonly errorText?: string;
  readonly searchable?: boolean;
  readonly sheetTitle?: string;
  readonly disabled?: boolean;
}

export function AppSelect<T extends string = string>({
  label,
  placeholder,
  value,
  options,
  onChange,
  errorText,
  searchable = false,
  sheetTitle,
  disabled = false,
}: AppSelectProps<T>) {
  const { colors, layout, radius, spacing } = useAppTheme();
  const { bi } = useTranslation();
  const resolvedPlaceholder = placeholder ?? bi('নির্বাচন করুন', 'Select');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        (opt.subtitle?.toLowerCase().includes(trimmed) ?? false)
    );
  }, [options, query]);

  return (
    <View style={[styles.wrapper, { gap: spacing.xs }]}>
      {label ? (
        <AppText variant="secondary" color="secondary" weight="medium">
          {label}
        </AppText>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? resolvedPlaceholder}
        disabled={disabled}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.trigger,
          {
            minHeight: layout.controlHeightMd,
            backgroundColor: disabled ? colors.surfaceRaised : colors.surface,
            borderColor: errorText ? colors.negative : colors.borderStrong,
            borderRadius: radius.sm,
            borderCurve: 'continuous',
            paddingHorizontal: spacing.md,
            opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          },
        ]}
      >
        <AppText
          variant="body"
          color={selectedOption ? 'primary' : 'muted'}
          numberOfLines={1}
          style={styles.triggerText}
        >
          {selectedOption ? selectedOption.label : resolvedPlaceholder}
        </AppText>
        <ChevronDown size={18} strokeWidth={1.5} color={colors.textMuted} />
      </Pressable>

      {errorText ? (
        <AppText variant="caption" color="negative">
          {errorText}
        </AppText>
      ) : null}

      <AppBottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={sheetTitle ?? label ?? resolvedPlaceholder}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          {searchable ? (
            <AppSearchInput value={query} onChangeText={setQuery} />
          ) : null}

          <View style={{ gap: spacing.xs }}>
            {filteredOptions.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.optionRow,
                    {
                      minHeight: layout.touchTarget,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: isSelected
                        ? colors.accentMuted
                        : pressed
                          ? colors.surfaceRaised
                          : 'transparent',
                    },
                  ]}
                >
                  <View style={styles.optionTextWrap}>
                    <AppText
                      variant="body"
                      weight={isSelected ? 'medium' : 'regular'}
                      color={isSelected ? 'accent' : 'primary'}
                    >
                      {option.label}
                    </AppText>
                    {option.subtitle ? (
                      <AppText variant="caption" color="muted">
                        {option.subtitle}
                      </AppText>
                    ) : null}
                  </View>
                  {isSelected ? (
                    <Check size={18} strokeWidth={1.5} color={colors.accentText} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </AppBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 8,
  },
  triggerText: {
    flex: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionTextWrap: {
    flex: 1,
  },
});
