import { Search, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/lib/theme';

import { AppInput } from './AppInput';

export interface AppSearchInputProps {
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  readonly placeholder?: string;
  readonly rightAction?: React.ReactNode;
  readonly containerStyle?: ViewStyle;
  readonly testID?: string;
}

export function AppSearchInput({
  value,
  onChangeText,
  placeholder = 'খুঁজুন',
  rightAction,
  containerStyle,
  testID,
}: AppSearchInputProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <AppInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      returnKeyType="search"
      autoCorrect={false}
      autoCapitalize="none"
      containerStyle={containerStyle}
      testID={testID}
      leftSlot={<Search size={18} strokeWidth={1.5} color={colors.textMuted} />}
      rightSlot={
        <View style={[styles.rightRow, { gap: spacing.xs }]}>
          {value.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="সার্চ মুছুন"
              onPress={() => onChangeText('')}
              hitSlop={8}
              style={styles.clearBtn}
            >
              <X size={16} strokeWidth={1.5} color={colors.textMuted} />
            </Pressable>
          ) : null}
          {rightAction}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearBtn: {
    padding: 4,
  },
});
