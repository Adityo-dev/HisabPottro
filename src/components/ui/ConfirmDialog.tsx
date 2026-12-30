import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { AppButton } from './AppButton';
import { AppModal } from './AppModal';
import { AppText } from './AppText';

export interface ConfirmDialogProps {
  readonly visible: boolean;
  readonly title: string;
  readonly description?: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly destructive?: boolean;
  readonly loading?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { spacing } = useAppTheme();
  const { t } = useTranslation();
  const resolvedConfirm = confirmLabel ?? t('common.confirm');
  const resolvedCancel = cancelLabel ?? t('common.cancel');

  return (
    <AppModal
      visible={visible}
      onClose={onCancel}
      title={title}
      dismissible={!loading}
    >
      {description ? (
        <AppText variant="body" color="secondary">
          {description}
        </AppText>
      ) : null}

      <View style={[styles.actions, { gap: spacing.sm }]}>
        <View style={styles.actionItem}>
          <AppButton
            label={resolvedCancel}
            variant="secondary"
            disabled={loading}
            onPress={onCancel}
            fullWidth
          />
        </View>
        <View style={styles.actionItem}>
          <AppButton
            label={resolvedConfirm}
            variant={destructive ? 'danger' : 'primary'}
            loading={loading}
            onPress={onConfirm}
            fullWidth
          />
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionItem: {
    flex: 1,
  },
});
