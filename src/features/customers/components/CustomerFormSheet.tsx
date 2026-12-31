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
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
} from '../hooks/useCustomers';
import {
  customerFormSchema,
  type CustomerFormValues,
} from '../schemas/customer.schema';
import type { CustomerListItem } from '../types/customer.types';

export interface CustomerFormSheetProps {
  readonly visible: boolean;
  readonly existingCustomer?: CustomerListItem | null;
  readonly onClose: () => void;
  readonly onSaved?: (customerId: string) => void;
}

export function CustomerFormSheet({
  visible,
  existingCustomer,
  onClose,
  onSaved,
}: CustomerFormSheetProps) {
  const { spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateCustomerMutation();
  const updateMutation = useUpdateCustomerMutation();

  const isEdit = Boolean(existingCustomer);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      notes: '',
      openingDueText: '',
    },
  });

  useEffect(() => {
    if (visible) {
      reset({
        name: existingCustomer?.name ?? '',
        phone: existingCustomer?.phone ?? '',
        address: existingCustomer?.address ?? '',
        notes: existingCustomer?.notes ?? '',
        openingDueText: '',
      });
    }
  }, [visible, existingCustomer, reset]);

  const onSubmit = async (values: CustomerFormValues) => {
    const payload = {
      name: values.name,
      phone: values.phone,
      address: values.address,
      notes: values.notes?.trim() || null,
      openingDuePaisa: values.openingDueText
        ? parseInputToPaisa(values.openingDueText)
        : 0,
    };

    try {
      if (existingCustomer) {
        await updateMutation.mutateAsync({
          id: existingCustomer.id,
          input: payload,
        });
        showToast(
          bi('কাস্টমারের তথ্য হালনাগাদ হয়েছে', 'Customer updated'),
          'success'
        );
        onSaved?.(existingCustomer.id);
      } else {
        const createdId = await createMutation.mutateAsync(payload);
        showToast(
          bi('নতুন কাস্টমার যোগ হয়েছে', 'New customer added'),
          'success'
        );
        onSaved?.(createdId);
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('কাস্টমারের তথ্য সংরক্ষণ করা যায়নি', 'Failed to save customer'),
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
          ? bi('কাস্টমার সম্পাদনা', 'Edit Customer')
          : bi('নতুন কাস্টমার যোগ', 'Add New Customer')
      }
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <AppInput
              label={bi('কাস্টমারের নাম', 'Customer Name')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi('যেমন: মো. রফিকুল ইসলাম', 'e.g. Rafiqul Islam')}
              errorText={errors.name?.message}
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
              placeholder={bi('এলাকা বা বাজারের নাম', 'Area or market name')}
              errorText={errors.address?.message}
            />
          )}
        />
        {!isEdit ? (
          <Controller
            control={control}
            name="openingDueText"
            render={({ field }) => (
              <AppInput
                label={bi('পূর্বের বাকি (যদি থাকে, টাকা)', 'Opening Due (Optional, BDT)')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                numericMode={{ allowDecimal: true }}
                keyboardType="decimal-pad"
                placeholder={digits('0.00')}
                errorText={errors.openingDueText?.message}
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
              placeholder={bi('ব্যক্তিগত বা ব্যবসার নোট', 'Personal or business notes')}
              errorText={errors.notes?.message}
            />
          )}
        />
        <AppButton
          label={
            isEdit
              ? bi('পরিবর্তন সংরক্ষণ করুন', 'Save Changes')
              : bi('কাস্টমার যোগ করুন', 'Add Customer')
          }
          loading={createMutation.isPending || updateMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
