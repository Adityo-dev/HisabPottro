import { X } from 'lucide-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/lib/theme';

import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';

export interface AppBottomSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly title?: string;
  readonly children: React.ReactNode;
  readonly maxHeightPercent?: number;
}

export function AppBottomSheet({
  visible,
  onClose,
  title,
  children,
  maxHeightPercent = 82,
}: AppBottomSheetProps) {
  const { colors, radius, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="শিট বন্ধ করুন"
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderTopLeftRadius: radius.lg,
                borderTopRightRadius: radius.lg,
                borderCurve: 'continuous',
                paddingHorizontal: spacing.lg,
                paddingTop: spacing.sm,
                paddingBottom: Math.max(insets.bottom, spacing.lg),
                maxHeight: `${maxHeightPercent}%`,
              },
            ]}
          >
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong, borderRadius: radius.xs },
              ]}
            />
            {title ? (
              <View style={[styles.header, { paddingVertical: spacing.md }]}>
                <AppText variant="title" style={styles.title}>
                  {title}
                </AppText>
                <AppIconButton
                  accessibilityLabel="বন্ধ করুন"
                  variant="ghost"
                  size={36}
                  onPress={onClose}
                  icon={<X size={18} strokeWidth={1.5} color={colors.textMuted} />}
                />
              </View>
            ) : null}
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  handle: {
    width: 36,
    height: 4,
    alignSelf: 'center',
    marginTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
  },
});
