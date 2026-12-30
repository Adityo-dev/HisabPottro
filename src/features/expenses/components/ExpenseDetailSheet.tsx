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
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/app';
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
  const showToast = useUiStore((s) => s.showToast);
  const deleteMutation = useDeleteExpenseMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!expense) return null;

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync(expense.id);
      setConfirmDelete(false);
      onClose();
      showToast('খরচটি মুছে ফেলা হয়েছে', 'info');
    } catch {
      showToast('খরচ মুছা যায়নি', 'error');
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="খরচের বিবরণ">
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
                তারিখ ও সময়
              </AppText>
              <AppText variant="secondary" weight="medium">
                {formatDateTimeBn(expense.spentAt)}
              </AppText>
            </View>

            <View style={styles.metaRow}>
              <AppText variant="secondary" color="secondary">
                পরিশোধের মাধ্যম
              </AppText>
              <AppText variant="secondary" weight="medium">
                {PAYMENT_METHOD_LABELS[expense.paymentMethod] ??
                  expense.paymentMethod}
              </AppText>
            </View>

            {expense.note ? (
              <View style={styles.metaRow}>
                <AppText variant="secondary" color="secondary">
                  নোট
                </AppText>
                <AppText variant="secondary">{expense.note}</AppText>
              </View>
            ) : null}
          </View>
        </AppCard>

        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <AppButton
            label="সম্পাদনা"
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
            label="মুছুন"
            variant="danger"
            leftIcon={<Trash2 size={15} strokeWidth={1.5} color="#FDFBF7" />}
            onPress={() => setConfirmDelete(true)}
            style={styles.halfBtn}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title="খরচটি মুছে ফেলবেন?"
        description="খরচের এন্ট্রি ও সংশ্লিষ্ট ক্যাশবুক হিসাব মুছে যাবে।"
        confirmLabel="মুছে ফেলুন"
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
