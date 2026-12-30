import { X } from 'lucide-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { useAppTheme } from '@/lib/theme';
import { getElevation } from '@/lib/theme/shadows';

import { AppIconButton } from './AppIconButton';
import { AppText } from './AppText';

export interface AppModalProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly title?: string;
  readonly children: React.ReactNode;
  readonly dismissible?: boolean;
}

export function AppModal({
  visible,
  onClose,
  title,
  children,
  dismissible = true,
}: AppModalProps) {
  const { colors, radius, spacing } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismissible ? onClose : undefined}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View
          style={[
            styles.backdrop,
            { backgroundColor: colors.overlay, padding: spacing.lg },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismissible ? onClose : undefined}
            accessibilityLabel="বন্ধ করুন"
          />
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                padding: spacing.xl,
                gap: spacing.lg,
              },
              getElevation(colors.isDark, 'floating'),
            ]}
          >
            {title ? (
              <View style={styles.header}>
                <AppText variant="title" style={styles.headerTitle}>
                  {title}
                </AppText>
                {dismissible ? (
                  <AppIconButton
                    accessibilityLabel="বন্ধ করুন"
                    variant="ghost"
                    size={36}
                    onPress={onClose}
                    icon={<X size={18} strokeWidth={1.5} color={colors.textMuted} />}
                  />
                ) : null}
              </View>
            ) : null}
            {children}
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    flex: 1,
  },
});
