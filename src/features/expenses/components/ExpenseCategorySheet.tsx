import { zodResolver } from '@hookform/resolvers/zod';
import { FolderPlus, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppIconButton,
  AppInput,
  AppText,
  CurrencyText,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import {
  useCreateExpenseCategoryMutation,
  useDeleteExpenseCategoryMutation,
  useExpenseCategoriesQuery,
} from '../hooks/useExpenses';
import {
  expenseCategoryFormSchema,
  type ExpenseCategoryFormValues,
} from '../schemas/expense.schema';

export interface ExpenseCategorySheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
}

function ExpenseCategoryBody() {
  const { colors, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const categoriesQuery = useExpenseCategoriesQuery();
  const createMutation = useCreateExpenseCategoryMutation();
  const deleteMutation = useDeleteExpenseCategoryMutation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseCategoryFormValues>({
    resolver: zodResolver(expenseCategoryFormSchema),
    defaultValues: { name: '' },
  });

  const onSubmit = async (values: ExpenseCategoryFormValues) => {
    try {
      await createMutation.mutateAsync(values.name);
      reset({ name: '' });
      showToast('নতুন খরচের খাত যোগ হয়েছে', 'success');
    } catch {
      showToast('খাত যোগ করা যায়নি', 'error');
    }
  };

  const handleDelete = async (categoryId: string) => {
    try {
      await deleteMutation.mutateAsync(categoryId);
      showToast('খরচের খাত মুছে ফেলা হয়েছে', 'info');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'খাত মুছা যায়নি',
        'error'
      );
    }
  };

  const categories = categoriesQuery.data ?? [];

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      <View style={[styles.addRow, { gap: spacing.sm }]}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <AppInput
              label="নতুন খাতের নাম"
              value={field.value}
              onChangeText={field.onChange}
              placeholder="যেমন: জেনারেটর জ্বালানি"
              errorText={errors.name?.message}
              containerStyle={styles.flexInput}
            />
          )}
        />
        <AppButton
          label="যোগ"
          leftIcon={
            <FolderPlus
              size={15}
              strokeWidth={1.6}
              color={colors.primaryActionText}
            />
          }
          loading={createMutation.isPending}
          onPress={handleSubmit(onSubmit)}
        />
      </View>

      <AppCard padding="none">
        {categories.map((cat, idx) => (
          <React.Fragment key={cat.id}>
            <View
              style={[
                styles.catRow,
                {
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="body" weight="medium">
                  {cat.name}
                </AppText>
                <AppText variant="caption" color="muted">
                  {toBengaliDigits(cat.expenseCount)}টি ভাউচার ·{' '}
                  <CurrencyText
                    paisa={cat.totalAmountPaisa}
                    variant="caption"
                    color="secondary"
                  />
                </AppText>
              </View>
              {cat.expenseCount === 0 ? (
                <AppIconButton
                  accessibilityLabel="খাত মুছুন"
                  variant="ghost"
                  size={34}
                  onPress={() => void handleDelete(cat.id)}
                  icon={
                    <Trash2
                      size={16}
                      strokeWidth={1.5}
                      color={colors.negative}
                    />
                  }
                />
              ) : null}
            </View>
            {idx < categories.length - 1 ? <AppDivider /> : null}
          </React.Fragment>
        ))}
      </AppCard>
    </View>
  );
}

export function ExpenseCategorySheet({
  visible,
  onClose,
}: ExpenseCategorySheetProps) {
  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="খরচের খাতসমূহ">
      {visible ? <ExpenseCategoryBody /> : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  addRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  flexInput: {
    flex: 1,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
