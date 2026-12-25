import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useAppTheme } from '@/lib/theme';

import { FLOATING_DOCK_CLEARANCE } from './FloatingTabBar';

export interface AppScreenProps {
  readonly children: React.ReactNode;
  readonly scroll?: boolean;
  readonly edges?: readonly Edge[];
  readonly contentContainerStyle?: ViewStyle;
  readonly padded?: boolean;
  readonly hasTabBar?: boolean;
  readonly backgroundColor?: string;
  readonly header?: React.ReactNode;
  readonly footer?: React.ReactNode;
}

export function AppScreen({
  children,
  scroll = true,
  edges = ['top'],
  contentContainerStyle,
  padded = true,
  hasTabBar = false,
  backgroundColor,
  header,
  footer,
}: AppScreenProps) {
  const { colors, layout, spacing } = useAppTheme();

  const innerPadding = padded ? layout.pagePadding : 0;
  const bottomPadding = hasTabBar ? FLOATING_DOCK_CLEARANCE : spacing.xxxl;

  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.root,
        { backgroundColor: backgroundColor ?? colors.background },
      ]}
    >
      {header}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scroll ? (
          <ScrollView
            style={[styles.flex, { backgroundColor: colors.background }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              {
                paddingHorizontal: innerPadding,
                paddingTop: padded ? spacing.md : 0,
                paddingBottom: bottomPadding,
                gap: spacing.lg,
              },
              contentContainerStyle,
            ]}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.flex,
              {
                backgroundColor: colors.background,
                paddingHorizontal: innerPadding,
                paddingBottom: hasTabBar ? FLOATING_DOCK_CLEARANCE : 0,
              },
              contentContainerStyle,
            ]}
          >
            {children}
          </View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
});
