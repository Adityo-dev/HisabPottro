import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppBottomSheet, AppButton, AppInput, AppText } from '@/components';
import { useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import { useChangeCredentialsMutation } from '../hooks/useSettings';
import { changeCredentialsSchema } from '../schemas/settings.schema';

export interface ChangePasswordSheetProps {
  readonly visible: boolean;
  readonly userId: string;
  readonly onClose: () => void;
}

interface Errors {
  currentPassword?: string;
  newPassword?: string;
  newPin?: string;
}

function ChangePasswordBody({
  userId,
  onClose,
}: Omit<ChangePasswordSheetProps, 'visible'>) {
  const router = useRouter();
  const { spacing } = useAppTheme();
  const { t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const mutation = useChangeCredentialsMutation();
  const logoutMutation = useLogoutMutation();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const handleSubmit = async () => {
    const parsed = changeCredentialsSchema.safeParse({
      currentPassword,
      newPassword,
      newPin,
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    try {
      await mutation.mutateAsync({
        userId,
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        newPin: parsed.data.newPin,
      });
      await logoutMutation.mutateAsync(true);
      onClose();
      showToast(
        bi(
          'পাসওয়ার্ড ও পিন পরিবর্তন হয়েছে — নিরাপত্তার জন্য নতুন তথ্য দিয়ে পুনরায় লগইন করুন',
          'Password & PIN updated — sign in again with your new credentials'
        ),
        'success'
      );
      router.replace(ROUTES.auth.login);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi('পাসওয়ার্ড পরিবর্তন করা যায়নি', 'Could not update credentials'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppText variant="caption" color="secondary">
        {bi(
          'নিরাপত্তার স্বার্থে পাসওয়ার্ড বা পিন পরিবর্তন করলে সব ডিভাইসের বর্তমান সেশন বাতিল হবে এবং নতুন তথ্য দিয়ে লগইন করতে হবে।',
          'For security, updating credentials signs out all active sessions so you can sign back in cleanly.'
        )}
      </AppText>

      <AppInput
        label={bi('বর্তমান পাসওয়ার্ড', 'Current Password')}
        placeholder={bi('বর্তমান পাসওয়ার্ড লিখুন', 'Enter current password')}
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
        errorText={errors.currentPassword}
      />

      <AppInput
        label={bi('নতুন পাসওয়ার্ড', 'New Password')}
        placeholder={bi('কমপক্ষে ৮ অক্ষর', 'At least 8 characters')}
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
        errorText={errors.newPassword}
      />

      <AppInput
        label={bi('নতুন ৪ সংখ্যার পিন', 'New 4-Digit PIN')}
        placeholder={digits('1234')}
        value={newPin}
        onChangeText={setNewPin}
        numericMode={{ allowDecimal: false }}
        maxLength={4}
        errorText={errors.newPin}
      />

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <AppButton
          label={t('common.cancel')}
          variant="secondary"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <AppButton
          label={bi('পরিবর্তন সংরক্ষণ', 'Save Changes')}
          loading={mutation.isPending || logoutMutation.isPending}
          onPress={() => void handleSubmit()}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

export function ChangePasswordSheet({
  visible,
  userId,
  onClose,
}: ChangePasswordSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('পাসওয়ার্ড ও পিন পরিবর্তন', 'Change Password & PIN')}
    >
      {visible ? (
        <ChangePasswordBody key={userId} userId={userId} onClose={onClose} />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
