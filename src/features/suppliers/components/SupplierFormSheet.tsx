import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { AppBottomSheet, AppButton, AppInput } from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import {
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
} from '../hooks/useSuppliers';
import {
  supplierFormSchema,
  type SupplierFormValues,
} from '../schemas/supplier.schema';
import type { SupplierListItem } from '../types/supplier.types';

export interface SupplierFormSheetProps {
  readonly visible: boolean;
  readonly existingSupplier?: SupplierListItem | null;
  readonly onClose: () => void;
  readonly onSaved?: (supplierId: string) => void;
}

export function SupplierFormSheet({
  visible,
  existingSupplier,
  onClose,
  onSaved,
}: SupplierFormSheetProps) {
  const { spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateSupplierMutation();
  const updateMutation = useUpdateSupplierMutation();

  const isEdit = Boolean(existingSupplier);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      name: '',
      companyName: '',
      phone: '',
      address: '',
      notes: '',
      openingPayableText: '',
    },
  });

  useEffect(() => {
    if (visible) {
      reset({
        name: existingSupplier?.name ?? '',
        companyName: existingSupplier?.companyName ?? '',
        phone: existingSupplier?.phone ?? '',
        address: existingSupplier?.address ?? '',
        notes: existingSupplier?.notes ?? '',
        openingPayableText: '',
      });
    }
  }, [visible, existingSupplier, reset]);

  const onSubmit = async (values: SupplierFormValues) => {
    const payload = {
      name: values.name,
      companyName: values.companyName,
      phone: values.phone,
      address: values.address,
      notes: values.notes?.trim() || null,
      openingPayablePaisa: values.openingPayableText
        ? parseInputToPaisa(values.openingPayableText)
        : 0,
    };

    try {
      if (existingSupplier) {
        await updateMutation.mutateAsync({
          id: existingSupplier.id,
          input: payload,
        });
        showToast(bi('সাপ্লায়ারের তথ্য হালনাগাদ হয়েছে', 'Supplier updated'), 'success');
        onSaved?.(existingSupplier.id);
      } else {
        const createdId = await createMutation.mutateAsync(payload);
        showToast(bi('নতুন সাপ্লায়ার যোগ হয়েছে', 'New supplier added'), 'success');
        onSaved?.(createdId);
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('সাপ্লায়ারের তথ্য সংরক্ষণ করা যায়নি', 'Failed to save supplier'),
        'error'
      );
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={
        isEdit
          ? bi('সাপ্লায়ার সম্পাদনা', 'Edit Supplier')
          : bi('নতুন সাপ্লায়ার যোগ', 'Add Supplier')
      }
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <AppInput
              label={bi('প্রতিনিধি বা মালিকের নাম', 'Contact Name')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi('যেমন: হাজী মো. আনোয়ার হোসেন', 'e.g. Anwar Hossain')}
              errorText={errors.name?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="companyName"
          render={({ field }) => (
            <AppInput
              label={bi('প্রতিষ্ঠানের নাম', 'Company Name')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi('যেমন: মেসার্স আনোয়ার ট্রেডার্স', 'e.g. Anwar Traders')}
              errorText={errors.companyName?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <AppInput
              label={bi('মোবাইল নম্বর', 'Mobile Number')}
              value={field.value}
              onChangeText={field.onChange}
              keyboardType="phone-pad"
              placeholder="017XXXXXXXX"
              errorText={errors.phone?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="address"
          render={({ field }) => (
            <AppInput
              label={bi('ঠিকানা', 'Address')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi('মার্কেট বা জেলার নাম', 'Market or district')}
              errorText={errors.address?.message}
            />
          )}
        />
        {!isEdit ? (
          <Controller
            control={control}
            name="openingPayableText"
            render={({ field }) => (
              <AppInput
                label={bi('পূর্বের দেনা (যদি থাকে, টাকা)', 'Opening Payable (Optional, BDT)')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                numericMode={{ allowDecimal: true }}
                keyboardType="decimal-pad"
                placeholder={digits('0.00')}
                errorText={errors.openingPayableText?.message}
              />
            )}
          />
        ) : null}
        <Controller
          control={control}
          name="notes"
          render={({ field }) => (
            <AppInput
              label={bi('মন্তব্য (ঐচ্ছিক)', 'Notes (Optional)')}
              value={field.value ?? ''}
              onChangeText={field.onChange}
              placeholder={bi('সাপ্লায়ার সংক্রান্ত নোট', 'Supplier notes')}
              errorText={errors.notes?.message}
            />
          )}
        />
        <AppButton
          label={isEdit ? 'পরিবর্তন সংরক্ষণ করুন' : 'সাপ্লায়ার যোগ করুন'}
          loading={createMutation.isPending || updateMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
