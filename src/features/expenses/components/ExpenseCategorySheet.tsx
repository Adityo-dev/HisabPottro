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
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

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
  const { t, bi, digits } = useTranslation();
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
      showToast(
        bi('নতুন খরচের খাত যোগ হয়েছে', 'Expense category added'),
        'success'
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('খাত যোগ করা যায়নি', 'Could not add category'),
        'error'
      );
    }
  };

  const handleDelete = async (categoryId: string) => {
    try {
      await deleteMutation.mutateAsync(categoryId);
      showToast(bi('খরচের খাত মুছে ফেলা হয়েছে', 'Category deleted'), 'info');
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('খাত মুছা যায়নি', 'Could not delete category'),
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
              label={bi('নতুন খাতের নাম', 'New Category Name')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi(
                'যেমন: জেনারেটর জ্বালানি',
                'e.g. Generator Fuel'
              )}
              errorText={errors.name?.message}
              containerStyle={styles.flexInput}
            />
          )}
        />
        <AppButton
          label={t('common.add')}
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
                  {bi(
                    `${digits(cat.expenseCount)}টি ভাউচার`,
                    `${digits(cat.expenseCount)} vouchers`
                  )}{' '}
                  ·{' '}
                  <CurrencyText
                    paisa={cat.totalAmountPaisa}
                    variant="caption"
                    color="secondary"
                  />
                </AppText>
              </View>
              {cat.expenseCount === 0 ? (
                <AppIconButton
                  accessibilityLabel={bi('খাত মুছুন', 'Delete category')}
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
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('খরচের খাতসমূহ', 'Expense Categories')}
    >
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
