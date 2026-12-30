import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppBottomSheet, AppButton, AppInput } from '@/components';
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
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const mutation = useChangeCredentialsMutation();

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
      showToast('পাসওয়ার্ড ও পিন হালনাগাদ হয়েছে', 'success');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি',
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppInput
        label="বর্তমান পাসওয়ার্ড"
        placeholder="demo1234"
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
        errorText={errors.currentPassword}
      />

      <AppInput
        label="নতুন পাসওয়ার্ড"
        placeholder="কমপক্ষে ৪ অক্ষর"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
        errorText={errors.newPassword}
      />

      <AppInput
        label="নতুন ৪ সংখ্যার পিন"
        placeholder="১২৩৪"
        value={newPin}
        onChangeText={setNewPin}
        numericMode={{ allowDecimal: false }}
        maxLength={4}
        errorText={errors.newPin}
      />

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <AppButton
          label="বাতিল"
          variant="secondary"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <AppButton
          label="পরিবর্তন সংরক্ষণ"
          loading={mutation.isPending}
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
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="পাসওয়ার্ড ও পিন পরিবর্তন"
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
