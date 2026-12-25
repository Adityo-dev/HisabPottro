import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppText,
  FormField,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import { useResetPasswordMutation } from '../hooks/useAuth';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../schemas/auth.schema';

export interface ForgotPasswordSheetProps {
  readonly visible: boolean;
  readonly initialPhone?: string;
  readonly onClose: () => void;
}

export function ForgotPasswordSheet({
  visible,
  initialPhone = '',
  onClose,
}: ForgotPasswordSheetProps) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((state) => state.showToast);
  const resetMutation = useResetPasswordMutation();
  const { reset: resetMutationState } = resetMutation;

  const { control, handleSubmit, reset } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      phone: initialPhone,
      otp: '',
      newPassword: '',
    },
  });

  useEffect(() => {
    if (visible) {
      reset({
        phone: initialPhone,
        otp: '',
        newPassword: '',
      });
      resetMutationState();
    }
  }, [initialPhone, reset, resetMutationState, visible]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await resetMutation.mutateAsync(values);
      showToast('নতুন পাসওয়ার্ড সংরক্ষণ করা হয়েছে', 'success');
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি';
      showToast(message, 'error');
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="পাসওয়ার্ড রিসেট (ডেমো)"
    >
      <View style={[styles.form, { gap: spacing.md, paddingBottom: spacing.lg }]}>
        <AppText variant="secondary" color="secondary">
          রেজিস্টার্ড মোবাইল নম্বর ও ডেমো যাচাই কোড (১২৩৪) দিয়ে নতুন পাসওয়ার্ড সেট করুন।
        </AppText>

        <FormField
          control={control}
          name="phone"
          label="মোবাইল নম্বর"
          placeholder="০১৭১১-১১২২৩৩"
          keyboardType="phone-pad"
          numericMode={{ allowDecimal: false, allowNegative: false }}
        />

        <FormField
          control={control}
          name="otp"
          label="ডেমো যাচাই কোড"
          placeholder="১২৩৪"
          keyboardType="number-pad"
          numericMode={{ allowDecimal: false, allowNegative: false }}
        />

        <FormField
          control={control}
          name="newPassword"
          label="নতুন পাসওয়ার্ড"
          placeholder="নতুন পাসওয়ার্ড লিখুন"
          secureTextEntry
        />

        {resetMutation.error instanceof Error ? (
          <AppText variant="caption" color="negative">
            {resetMutation.error.message}
          </AppText>
        ) : null}

        <View style={[styles.actions, { gap: spacing.sm }]}>
          <View style={styles.btnWrap}>
            <AppButton
              label="বাতিল"
              variant="secondary"
              onPress={onClose}
              fullWidth
            />
          </View>
          <View style={styles.btnWrap}>
            <AppButton
              label="পাসওয়ার্ড পরিবর্তন"
              loading={resetMutation.isPending}
              onPress={onSubmit}
              fullWidth
            />
          </View>
        </View>
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  form: {
    width: '100%',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  btnWrap: {
    flex: 1,
  },
});
