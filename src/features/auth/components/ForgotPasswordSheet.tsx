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
import { useTranslation } from '@/lib/i18n';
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
  const { bi, t } = useTranslation();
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
      showToast(
        bi('নতুন পাসওয়ার্ড সংরক্ষণ করা হয়েছে', 'New password saved'),
        'success'
      );
      onClose();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : bi('পাসওয়ার্ড পরিবর্তন করা যায়নি', 'Failed to reset password');
      showToast(message, 'error');
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('পাসওয়ার্ড রিসেট (ডেমো)', 'Reset Password (Demo)')}
    >
      <View style={[styles.form, { gap: spacing.md, paddingBottom: spacing.lg }]}>
        <AppText variant="secondary" color="secondary">
          {bi(
            'রেজিস্টার্ড মোবাইল নম্বর ও ডেমো যাচাই কোড (১২৩৪) দিয়ে নতুন পাসওয়ার্ড সেট করুন।',
            'Enter your registered phone and demo OTP (1234) to set a new password.'
          )}
        </AppText>

        <FormField
          control={control}
          name="phone"
          label={t('auth.phoneLabel')}
          placeholder={bi('০১৭১১-১১২২৩৩', '01711-112233')}
          keyboardType="phone-pad"
          numericMode={{ allowDecimal: false, allowNegative: false }}
        />

        <FormField
          control={control}
          name="otp"
          label={bi('ডেমো যাচাই কোড', 'Demo Verification Code')}
          placeholder={bi('১২৩৪', '1234')}
          keyboardType="number-pad"
          numericMode={{ allowDecimal: false, allowNegative: false }}
        />

        <FormField
          control={control}
          name="newPassword"
          label={bi('নতুন পাসওয়ার্ড', 'New Password')}
          placeholder={bi('নতুন পাসওয়ার্ড লিখুন', 'Enter new password')}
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
              label={t('common.cancel')}
              variant="secondary"
              onPress={onClose}
              fullWidth
            />
          </View>
          <View style={styles.btnWrap}>
            <AppButton
              label={bi('পাসওয়ার্ড পরিবর্তন', 'Update Password')}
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
