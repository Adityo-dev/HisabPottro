import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppText,
  CurrencyText,
  PaymentMethodSelector,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import { useCollectDueMutation } from '../hooks/useCustomers';
import {
  dueCollectionFormSchema,
  type DueCollectionFormValues,
} from '../schemas/customer.schema';
import type { CustomerListItem } from '../types/customer.types';

export interface DueCollectionSheetProps {
  readonly visible: boolean;
  readonly customer: CustomerListItem | null;
  readonly onClose: () => void;
}

export function DueCollectionSheet({
  visible,
  customer,
  onClose,
}: DueCollectionSheetProps) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const collectMutation = useCollectDueMutation();

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DueCollectionFormValues>({
    resolver: zodResolver(dueCollectionFormSchema),
    defaultValues: {
      method: 'cash',
      amountText: '',
      note: '',
    },
  });

  useEffect(() => {
    if (visible && customer) {
      reset({
        method: 'cash',
        amountText:
          customer.currentDuePaisa > 0
            ? (customer.currentDuePaisa / 100).toString()
            : '',
        note: '',
      });
    }
  }, [visible, customer, reset]);

  if (!customer) return null;

  const onSubmit = async (values: DueCollectionFormValues) => {
    try {
      await collectMutation.mutateAsync({
        customerId: customer.id,
        method: values.method,
        amountPaisa: parseInputToPaisa(values.amountText),
        note: values.note?.trim() || null,
      });
      showToast('বাকি আদায় সম্পন্ন হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'বাকি আদায় করা যায়নি',
        'error'
      );
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="বাকি আদায়">
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="body" weight="semibold">
            {customer.name}
          </AppText>
          <AppText variant="secondary" color="secondary">
            মোট পাওনা বাকি:{' '}
            <CurrencyText
              paisa={Math.max(0, customer.currentDuePaisa)}
              variant="secondary"
              weight="semibold"
              color="negative"
            />
          </AppText>
        </View>

        {customer.currentDuePaisa > 0 ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <AppButton
              label="পুরো বাকি"
              variant="secondary"
              size="sm"
              onPress={() =>
                setValue(
                  'amountText',
                  (customer.currentDuePaisa / 100).toString()
                )
              }
              style={{ flex: 1 }}
            />
            <AppButton
              label="অর্ধেক"
              variant="secondary"
              size="sm"
              onPress={() =>
                setValue(
                  'amountText',
                  (Math.round(customer.currentDuePaisa / 2) / 100).toString()
                )
              }
              style={{ flex: 1 }}
            />
          </View>
        ) : null}

        <Controller
          control={control}
          name="amountText"
          render={({ field }) => (
            <AppInput
              label="আদায়ের পরিমাণ (টাকা)"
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
          name="method"
          render={({ field }) => (
            <PaymentMethodSelector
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
              label="নোট (ঐচ্ছিক)"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              placeholder="যেমন: আংশিক বাকি জমা"
            />
          )}
        />

        <AppButton
          label="আদায় নিশ্চিত করুন"
          loading={collectMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
