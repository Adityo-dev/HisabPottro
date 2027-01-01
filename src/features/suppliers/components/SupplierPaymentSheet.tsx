import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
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
    setError,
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

  const watchedAmountText = useWatch({ control, name: 'amountText' });

  if (!supplier) return null;

  const maxPayablePaisa = Math.max(0, supplier.currentPayablePaisa);
  const enteredPaisa = parseInputToPaisa(watchedAmountText ?? '');
  const noPayableDue = maxPayablePaisa <= 0;
  const exceedsPayable = enteredPaisa > maxPayablePaisa;
  const liveError = noPayableDue
    ? bi('এই সাপ্লায়ারের কোনো বকেয়া দেনা নেই', 'No payable due remaining for this supplier')
    : exceedsPayable
      ? bi(
          `বর্তমান দেনা ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}-এর বেশি পরিশোধ করা যাবে না`,
          `Cannot pay more than current payable (৳ ${(maxPayablePaisa / 100).toFixed(2)})`
        )
      : errors.amountText?.message;

  const onSubmit = async (values: SupplierPaymentFormValues) => {
    if (noPayableDue) return;
    const amountPaisa = parseInputToPaisa(values.amountText);
    if (amountPaisa > maxPayablePaisa) {
      setError('amountText', {
        message: bi(
          `বর্তমান দেনা ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}-এর বেশি পরিশোধ করা যাবে না`,
          `Cannot pay more than current payable (৳ ${(maxPayablePaisa / 100).toFixed(2)})`
        ),
      });
      return;
    }
    try {
      await payMutation.mutateAsync({
        supplierId: supplier.id,
        method: values.method,
        amountPaisa,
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
              helperText={
                maxPayablePaisa > 0
                  ? bi(
                      `সর্বোচ্চ পরিশোধযোগ্য: ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}`,
                      `Max payable: ৳ ${(maxPayablePaisa / 100).toFixed(2)}`
                    )
                  : undefined
              }
              errorText={liveError}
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
          disabled={noPayableDue || exceedsPayable}
          loading={payMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
