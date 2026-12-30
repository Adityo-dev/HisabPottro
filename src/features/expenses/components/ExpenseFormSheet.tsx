import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSelect,
  PaymentMethodSelector,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import {
  useCreateExpenseMutation,
  useExpenseCategoriesQuery,
  useUpdateExpenseMutation,
} from '../hooks/useExpenses';
import {
  expenseFormSchema,
  type ExpenseFormValues,
} from '../schemas/expense.schema';
import type { ExpenseItem } from '../types/expense.types';

export interface ExpenseFormSheetProps {
  readonly visible: boolean;
  readonly existingExpense?: ExpenseItem | null;
  readonly onClose: () => void;
}

function ExpenseFormBody({
  existingExpense,
  onClose,
}: {
  readonly existingExpense?: ExpenseItem | null;
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const categoriesQuery = useExpenseCategoriesQuery();
  const createMutation = useCreateExpenseMutation();
  const updateMutation = useUpdateExpenseMutation();

  const categories = categoriesQuery.data ?? [];
  const defaultCategoryId = existingExpense?.categoryId ?? categories[0]?.id ?? '';

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      categoryId: defaultCategoryId,
      title: existingExpense?.title ?? '',
      amountText: existingExpense
        ? (existingExpense.amountPaisa / 100).toString()
        : '',
      paymentMethod: existingExpense?.paymentMethod ?? 'cash',
      note: existingExpense?.note ?? '',
    },
  });

  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
  }));

  const onSubmit = async (values: ExpenseFormValues) => {
    const payload = {
      categoryId: values.categoryId || defaultCategoryId,
      title: values.title,
      amountPaisa: parseInputToPaisa(values.amountText),
      paymentMethod: values.paymentMethod,
      note: values.note?.trim() || null,
    };

    try {
      if (existingExpense) {
        await updateMutation.mutateAsync({
          id: existingExpense.id,
          input: payload,
        });
        showToast(bi('খরচের তথ্য হালনাগাদ হয়েছে', 'Expense updated'), 'success');
      } else {
        await createMutation.mutateAsync(payload);
        showToast(bi('নতুন খরচ সংরক্ষণ করা হয়েছে', 'Expense saved'), 'success');
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('খরচ সংরক্ষণ করা যায়নি', 'Could not save expense'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <AppSelect
            label={bi('খরচের খাত', 'Expense Category')}
            value={field.value || defaultCategoryId}
            options={categoryOptions}
            placeholder={bi('খাত নির্বাচন করুন', 'Select category')}
            onChange={field.onChange}
            errorText={errors.categoryId?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="title"
        render={({ field }) => (
          <AppInput
            label={bi('খরচের বিবরণ', 'Expense Title')}
            value={field.value}
            onChangeText={field.onChange}
            placeholder={bi(
              'যেমন: দোকানের বিদ্যুৎ বিল বা ভ্যান ভাড়া',
              'e.g. Store electricity bill or transport'
            )}
            errorText={errors.title?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="amountText"
        render={({ field }) => (
          <AppInput
            label={bi('পরিমাণ (টাকা)', 'Amount (৳)')}
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder={digits('0.00')}
            errorText={errors.amountText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="paymentMethod"
        render={({ field }) => (
          <PaymentMethodSelector
            label={bi('পরিশোধের মাধ্যম', 'Payment Method')}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label={bi('মন্তব্য (ঐচ্ছিক)', 'Note (Optional)')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder={bi('ভাউচার নম্বর বা নোট', 'Voucher number or note')}
          />
        )}
      />

      <AppButton
        label={
          existingExpense
            ? bi('পরিবর্তন সংরক্ষণ করুন', 'Save Changes')
            : bi('খরচ যোগ করুন', 'Add Expense')
        }
        loading={createMutation.isPending || updateMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function ExpenseFormSheet({
  visible,
  existingExpense,
  onClose,
}: ExpenseFormSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={
        existingExpense
          ? bi('খরচ সম্পাদনা', 'Edit Expense')
          : bi('নতুন খরচ এন্ট্রি', 'New Expense')
      }
    >
      {visible ? (
        <ExpenseFormBody
          key={existingExpense?.id ?? 'new-expense'}
          existingExpense={existingExpense}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}
