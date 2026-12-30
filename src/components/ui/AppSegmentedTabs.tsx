import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

import { AppText } from './AppText';

export interface SegmentedTabOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
}

export interface AppSegmentedTabsProps<T extends string = string> {
  readonly options: readonly SegmentedTabOption<T>[];
  readonly selectedId: T;
  readonly onSelect: (id: T) => void;
  readonly tone?: 'default' | 'hero';
  readonly style?: ViewStyle;
}

export function AppSegmentedTabs<T extends string = string>({
  options,
  selectedId,
  onSelect,
  tone = 'default',
  style,
}: AppSegmentedTabsProps<T>) {
  const { colors, layout, radius, spacing } = useAppTheme();

  const isHero = tone === 'hero';
  const trackBg = isHero ? colors.heroSurface : colors.surfaceRaised;
  const trackBorder = isHero ? colors.heroBorder : colors.border;

  return (
    <View
      style={[
        styles.track,
        {
          minHeight: layout.controlHeightMd,
          backgroundColor: trackBg,
          borderColor: trackBorder,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          padding: spacing.xs,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const active = option.id === selectedId;
        const activeBg = isHero ? colors.heroAccent : colors.primaryActionBg;
        const activeText = isHero
          ? colors.heroAccentText
          : colors.primaryActionText;
        const inactiveText = isHero
          ? colors.heroTextMuted
          : colors.textSecondary;

        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.id)}
            style={({ pressed }) => [
              styles.tab,
              {
                minHeight: layout.controlHeightSm,
                borderRadius: radius.sm,
                borderCurve: 'continuous',
                paddingHorizontal: spacing.md,
                backgroundColor: active ? activeBg : 'transparent',
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <AppText
              variant="secondary"
              weight={active ? 'semibold' : 'medium'}
              numberOfLines={1}
              style={{ color: active ? activeText : inactiveText }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
