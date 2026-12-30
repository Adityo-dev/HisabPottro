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
        showToast('খরচের তথ্য হালনাগাদ হয়েছে', 'success');
      } else {
        await createMutation.mutateAsync(payload);
        showToast('নতুন খরচ সংরক্ষণ করা হয়েছে', 'success');
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'খরচ সংরক্ষণ করা যায়নি',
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
            label="খরচের খাত"
            value={field.value || defaultCategoryId}
            options={categoryOptions}
            placeholder="খাত নির্বাচন করুন"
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
            label="খরচের বিবরণ"
            value={field.value}
            onChangeText={field.onChange}
            placeholder="যেমন: দোকানের বিদ্যুৎ বিল বা ভ্যান ভাড়া"
            errorText={errors.title?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="amountText"
        render={({ field }) => (
          <AppInput
            label="পরিমাণ (টাকা)"
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder="০.০০"
            errorText={errors.amountText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="paymentMethod"
        render={({ field }) => (
          <PaymentMethodSelector
            label="পরিশোধের মাধ্যম"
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
            label="মন্তব্য (ঐচ্ছিক)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder="ভাউচার নম্বর বা নোট"
          />
        )}
      />

      <AppButton
        label={existingExpense ? 'পরিবর্তন সংরক্ষণ করুন' : 'খরচ যোগ করুন'}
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
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={existingExpense ? 'খরচ সম্পাদনা' : 'নতুন খরচ এন্ট্রি'}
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
