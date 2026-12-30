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
import { useTranslation } from '@/lib/i18n';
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
  const { bi, digits } = useTranslation();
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
      showToast(bi('সাপ্লায়ারকে পরিশোধ সম্পন্ন হয়েছে', 'Supplier payment recorded'), 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('পরিশোধ করা যায়নি', 'Payment failed'),
        'error'
      );
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('দেনা পরিশোধ', 'Supplier Payment')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <AppText variant="body" weight="semibold">
            {supplier.companyName}
          </AppText>
          <AppText variant="secondary" color="secondary">
            {bi('মোট বকেয়া দেনা: ', 'Total Payable Due: ')}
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
              label={bi('পুরো দেনা', 'Full Due')}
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
              label={bi('অর্ধেক', 'Half')}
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
              label={bi('পরিশোধের পরিমাণ (টাকা)', 'Payment Amount (BDT)')}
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
              label={bi('নোট (ঐচ্ছিক)', 'Note (Optional)')}
              value={field.value ?? ''}
              onChangeText={field.onChange}
              placeholder={bi('যেমন: নগদ বা ব্যাংক ট্রান্সফার', 'e.g. Cash or bank transfer')}
            />
          )}
        />

        <AppButton
          label={bi('পরিশোধ নিশ্চিত করুন', 'Confirm Payment')}
          loading={payMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
