import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import { AppBottomSheet, AppButton, AppInput } from '@/components';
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
        showToast('কাস্টমারের তথ্য হালনাগাদ হয়েছে', 'success');
        onSaved?.(existingCustomer.id);
      } else {
        const createdId = await createMutation.mutateAsync(payload);
        showToast('নতুন কাস্টমার যোগ হয়েছে', 'success');
        onSaved?.(createdId);
      }
      onClose();
    } catch {
      showToast('কাস্টমারের তথ্য সংরক্ষণ করা যায়নি', 'error');
    }
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={isEdit ? 'কাস্টমার সম্পাদনা' : 'নতুন কাস্টমার যোগ'}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <AppInput
              label="কাস্টমারের নাম"
              value={field.value}
              onChangeText={field.onChange}
              placeholder="যেমন: মো. রফিকুল ইসলাম"
              errorText={errors.name?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <AppInput
              label="মোবাইল নম্বর"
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
              label="ঠিকানা"
              value={field.value}
              onChangeText={field.onChange}
              placeholder="এলাকা বা বাজারের নাম"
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
                label="পূর্বের বাকি (যদি থাকে, টাকা)"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                numericMode={{ allowDecimal: true }}
                keyboardType="decimal-pad"
                placeholder="০.০০"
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
              label="মন্তব্য (ঐচ্ছিক)"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              placeholder="ব্যক্তিগত বা ব্যবসার নোট"
              errorText={errors.notes?.message}
            />
          )}
        />
        <AppButton
          label={isEdit ? 'পরিবর্তন সংরক্ষণ করুন' : 'কাস্টমার যোগ করুন'}
          loading={createMutation.isPending || updateMutation.isPending}
          onPress={handleSubmit(onSubmit)}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}
