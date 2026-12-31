import { Pencil, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppText,
  ConfirmDialog,
  CurrencyText,
} from '@/components';
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { useDeleteExpenseMutation } from '../hooks/useExpenses';
import type { ExpenseItem } from '../types/expense.types';

export interface ExpenseDetailSheetProps {
  readonly visible: boolean;
  readonly expense: ExpenseItem | null;
  readonly onEdit: (expense: ExpenseItem) => void;
  readonly onClose: () => void;
}

export function ExpenseDetailSheet({
  visible,
  expense,
  onEdit,
  onClose,
}: ExpenseDetailSheetProps) {
  const { colors, spacing } = useAppTheme();
  const { locale, t, bi } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const deleteMutation = useDeleteExpenseMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!expense) return null;

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync(expense.id);
      setConfirmDelete(false);
      onClose();
      showToast(bi('খরচটি মুছে ফেলা হয়েছে', 'Expense deleted'), 'info');
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('খরচ মুছা যায়নি', 'Could not delete expense'),
        'error'
      );
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('খরচের বিবরণ', 'Expense Details')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppCard padding="md">
          <View style={{ gap: spacing.sm }}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <AppBadge label={expense.categoryName} tone="warning" />
                <AppText variant="title" weight="semibold">
                  {expense.title}
                </AppText>
              </View>
              <CurrencyText
                paisa={expense.amountPaisa}
                variant="figure"
                weight="semibold"
                color="negative"
              />
            </View>

            <AppDivider />

            <View style={styles.metaRow}>
              <AppText variant="secondary" color="secondary">
                {bi('তারিখ ও সময়', 'Date & Time')}
              </AppText>
              <AppText variant="secondary" weight="medium">
                {formatDateTimeBn(expense.spentAt, locale)}
              </AppText>
            </View>

            <View style={styles.metaRow}>
              <AppText variant="secondary" color="secondary">
                {bi('পরিশোধের মাধ্যম', 'Payment Method')}
              </AppText>
              <AppText variant="secondary" weight="medium">
                {getPaymentMethodLabel(expense.paymentMethod, locale)}
              </AppText>
            </View>

            {expense.note ? (
              <View style={styles.metaRow}>
                <AppText variant="secondary" color="secondary">
                  {t('common.note')}
                </AppText>
                <AppText variant="secondary">{expense.note}</AppText>
              </View>
            ) : null}
          </View>
        </AppCard>

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <AppButton
            label={t('common.edit')}
            variant="secondary"
            leftIcon={
              <Pencil size={15} strokeWidth={1.5} color={colors.textPrimary} />
            }
            onPress={() => {
              onClose();
              onEdit(expense);
            }}
            style={styles.halfBtn}
          />
          <AppButton
            label={t('common.delete')}
            variant="danger"
            leftIcon={<Trash2 size={15} strokeWidth={1.5} color={colors.dangerActionText} />}
            onPress={() => setConfirmDelete(true)}
            style={styles.halfBtn}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title={bi('খরচটি মুছে ফেলবেন?', 'Delete this expense?')}
        description={bi(
          'খরচের এন্ট্রি ও সংশ্লিষ্ট ক্যাশবুক হিসাব মুছে যাবে।',
          'This will remove the expense and its linked cashbook entry.'
        )}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
