import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore, type ToastMessage } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { getElevation } from '@/lib/theme/shadows';

import { AppText } from './AppText';

function ToastItem({ toast }: { readonly toast: ToastMessage }) {
  const { colors, radius, spacing } = useAppTheme();
  const dismissToast = useUiStore((state) => state.dismissToast);

  useEffect(() => {
    const timer = setTimeout(() => {
      dismissToast(toast.id);
    }, 3200);
    return () => clearTimeout(timer);
  }, [dismissToast, toast.id]);

  const toneColor =
    toast.variant === 'success'
      ? colors.positive
      : toast.variant === 'error'
        ? colors.negative
        : toast.variant === 'warning'
          ? colors.warning
          : colors.accentText;

  const icon =
    toast.variant === 'success' ? (
      <CheckCircle2 size={18} strokeWidth={1.5} color={toneColor} />
    ) : toast.variant === 'error' || toast.variant === 'warning' ? (
      <AlertCircle size={18} strokeWidth={1.5} color={toneColor} />
    ) : (
      <Info size={18} strokeWidth={1.5} color={toneColor} />
    );

  return (
    <View
      style={[
        styles.toast,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderStrong,
          borderRadius: radius.lg,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md,
          gap: spacing.sm,
        },
        getElevation(colors.isDark, 'floating'),
      ]}
    >
      {icon}
      <View style={styles.textWrap}>
        <AppText variant="secondary" weight="medium">
          {toast.title}
        </AppText>
        {toast.description ? (
          <AppText variant="caption" color="muted">
            {toast.description}
          </AppText>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="নোটিফিকেশন বন্ধ করুন"
        onPress={() => dismissToast(toast.id)}
        hitSlop={8}
      >
        <X size={16} strokeWidth={1.5} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

export function AppToastHost() {
  const toasts = useUiStore((state) => state.toasts);
  const insets = useSafeAreaInsets();
  const { spacing } = useAppTheme();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          top: insets.top + spacing.sm,
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
        },
      ]}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  textWrap: {
    flex: 1,
  },
});
