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

import { usePaySupplierMutation } from '../hooks/useSuppliers';
import {
  supplierPaymentFormSchema,
  type SupplierPaymentFormValues,
} from '../schemas/supplier.schema';
import type { SupplierListItem } from '../types/supplier.types';

export interface SupplierPaymentSheetProps {
  readonly visible: boolean;
  readonly supplier: SupplierListItem | null;
  readonly onClose: () => void;
}

export function SupplierPaymentSheet({
  visible,
  supplier,
  onClose,
}: SupplierPaymentSheetProps) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const payMutation = usePaySupplierMutation();

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SupplierPaymentFormValues>({
    resolver: zodResolver(supplierPaymentFormSchema),
    defaultValues: {
      method: 'cash',
      amountText: '',
      note: '',
    },
  });

  useEffect(() => {
    if (visible && supplier) {
      reset({
        method: 'cash',
        amountText:
          supplier.currentPayablePaisa > 0
            ? (supplier.currentPayablePaisa / 100).toString()
            : '',
        note: '',
      });
    }
  }, [visible, supplier, reset]);

  if (!supplier) return null;

  const onSubmit = async (values: SupplierPaymentFormValues) => {
    try {
      await payMutation.mutateAsync({
        supplierId: supplier.id,
        method: values.method,
        amountPaisa: parseInputToPaisa(values.amountText),
        note: values.note?.trim() || null,
      });
      showToast('সাপ্লায়ারকে পরিশোধ সম্পন্ন হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'পরিশোধ করা যায়নি',
        'error'
      );
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="দেনা পরিশোধ">
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="body" weight="semibold">
            {supplier.companyName}
          </AppText>
          <AppText variant="secondary" color="secondary">
            মোট বকেয়া দেনা:{' '}
            <CurrencyText
              paisa={Math.max(0, supplier.currentPayablePaisa)}
              variant="secondary"
              weight="semibold"
              color="warning"
            />
          </AppText>
        </View>

        {supplier.currentPayablePaisa > 0 ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <AppButton
              label="পুরো দেনা"
              variant="secondary"
              size="sm"
              onPress={() =>
                setValue(
                  'amountText',
                  (supplier.currentPayablePaisa / 100).toString()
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
                  (
                    Math.round(supplier.currentPayablePaisa / 2) / 100
                  ).toString()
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
              label="পরিশোধের পরিমাণ (টাকা)"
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
              placeholder="যেমন: নগদ বা ব্যাংক ট্রান্সফার"
            />
          )}
        />

        <AppButton
          label="পরিশোধ নিশ্চিত করুন"
          loading={payMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
