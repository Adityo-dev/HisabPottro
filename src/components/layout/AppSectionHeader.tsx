import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';

export interface AppSectionHeaderProps {
  readonly title: string;
  readonly actionLabel?: string;
  readonly onActionPress?: () => void;
  readonly rightSlot?: React.ReactNode;
}

export function AppSectionHeader({
  title,
  actionLabel,
  onActionPress,
  rightSlot,
}: AppSectionHeaderProps) {
  return (
    <View style={styles.row}>
      <AppText variant="subhead" weight="semibold" style={styles.title}>
        {title}
      </AppText>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="button" onPress={onActionPress} hitSlop={8}>
          <AppText variant="secondary" color="accent" weight="medium">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : (
        rightSlot ?? null
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
  },
});
