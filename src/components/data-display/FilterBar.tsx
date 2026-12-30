import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface FilterOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
}

export interface FilterBarProps<T extends string = string> {
  readonly options: readonly FilterOption<T>[];
  readonly selectedId: T;
  readonly onSelect: (id: T) => void;
}

export function FilterBar<T extends string = string>({
  options,
  selectedId,
  onSelect,
}: FilterBarProps<T>) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, { gap: spacing.xs }]}
    >
      {options.map((option) => {
        const active = option.id === selectedId;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active
                  ? colors.primaryActionBg
                  : colors.surface,
                borderColor: active
                  ? colors.primaryActionBg
                  : colors.borderStrong,
                borderRadius: radius.sm,
                borderCurve: 'continuous',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppText
              variant="secondary"
              weight={active ? 'semibold' : 'regular'}
              color={active ? 'onAccent' : 'secondary'}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    borderWidth: 1,
    minHeight: 34,
    justifyContent: 'center',
  },
});
