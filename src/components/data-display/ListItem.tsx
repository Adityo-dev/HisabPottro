import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/lib/theme';

export interface ListItemProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly leftIcon?: React.ReactNode;
  readonly rightContent?: React.ReactNode;
  readonly showChevron?: boolean;
  readonly onPress?: () => void;
  readonly showBottomDivider?: boolean;
  readonly style?: ViewStyle;
}

export function ListItem({
  title,
  subtitle,
  leftIcon,
  rightContent,
  showChevron = false,
  onPress,
  showBottomDivider = false,
  style,
}: ListItemProps) {
  const { colors, layout, radius, spacing } = useAppTheme();

  const content = (
    <View
      style={[
        styles.row,
        {
          minHeight: layout.touchTarget + 8,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          gap: spacing.md,
          borderBottomWidth: showBottomDivider ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      {leftIcon ? (
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor: colors.surfaceRaised,
              borderRadius: radius.sm,
              borderCurve: 'continuous',
            },
          ]}
        >
          {leftIcon}
        </View>
      ) : null}

      <View style={styles.textCol}>
        <AppText variant="body" weight="medium" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {rightContent ? <View style={styles.rightCol}>{rightContent}</View> : null}

      {showChevron ? (
        <ChevronRight size={18} strokeWidth={1.5} color={colors.textMuted} />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          pressed ? { backgroundColor: colors.surfaceRaised } : undefined,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
});
