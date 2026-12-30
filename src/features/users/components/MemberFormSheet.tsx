import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSelect,
  AppSwitch,
  AppText,
} from '@/components';
import { USER_ROLE_LABELS, type UserRole } from '@/lib/constants/app';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import {
  useCreateMemberMutation,
  useUpdateMemberMutation,
} from '../hooks/useUsers';
import { memberFormSchema, USER_ROLE_VALUES } from '../schemas/user.schema';
import type { TeamMemberItem } from '../types/user.types';

export interface MemberFormSheetProps {
  readonly visible: boolean;
  readonly member: TeamMemberItem | null;
  readonly isCurrentUser: boolean;
  readonly onClose: () => void;
}

const ROLE_OPTIONS = USER_ROLE_VALUES.map((role) => ({
  value: role,
  label: USER_ROLE_LABELS[role],
}));

interface FormErrors {
  fullName?: string;
  phone?: string;
  password?: string;
  pin?: string;
}

function MemberFormBody({
  member,
  isCurrentUser,
  onClose,
}: Omit<MemberFormSheetProps, 'visible'>) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateMemberMutation();
  const updateMutation = useUpdateMemberMutation();

  const isEdit = Boolean(member);
  const [fullName, setFullName] = useState(member?.fullName ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [role, setRole] = useState<UserRole>(member?.role ?? 'cashier');
  const [password, setPassword] = useState(member?.demoPassword ?? 'demo1234');
  const [pin, setPin] = useState(member?.demoPin ?? '1234');
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [errors, setErrors] = useState<FormErrors>({});

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async () => {
    const parsed = memberFormSchema.safeParse({
      fullName,
      phone,
      role,
      password,
      pin,
      isActive,
    });

    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      if (member) {
        await updateMutation.mutateAsync({
          id: member.id,
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          role: parsed.data.role,
          password: parsed.data.password,
          pin: parsed.data.pin,
          isActive: parsed.data.isActive,
        });
        showToast('সদস্যের তথ্য আপডেট হয়েছে', 'success');
      } else {
        await createMutation.mutateAsync({
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          role: parsed.data.role,
          password: parsed.data.password,
          pin: parsed.data.pin,
        });
        showToast('নতুন সদস্য যুক্ত করা হয়েছে', 'success');
      }
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'সদস্য সংরক্ষণ করা যায়নি',
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppInput
        label="সদস্যের পুরো নাম"
        placeholder="যেমন: তানভীর আহমেদ"
        value={fullName}
        onChangeText={setFullName}
        errorText={errors.fullName}
      />

      <AppInput
        label="মোবাইল নম্বর"
        placeholder="০১৭১১১২২৩৩"
        value={phone}
        onChangeText={setPhone}
        numericMode={{ allowDecimal: false }}
        maxLength={14}
        errorText={errors.phone}
      />

      <AppSelect<UserRole>
        label="দায়িত্ব ও রোল"
        value={role}
        options={ROLE_OPTIONS}
        onChange={setRole}
      />

      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={styles.half}>
          <AppInput
            label="লগইন পাসওয়ার্ড"
            placeholder="demo1234"
            value={password}
            onChangeText={setPassword}
            errorText={errors.password}
          />
        </View>
        <View style={styles.half}>
          <AppInput
            label="৪ সংখ্যার পিন"
            placeholder="১২৩৪"
            value={pin}
            onChangeText={setPin}
            numericMode={{ allowDecimal: false }}
            maxLength={4}
            errorText={errors.pin}
          />
        </View>
      </View>

      {isEdit ? (
        <AppSwitch
          label="সদস্য অ্যাকাউন্ট সক্রিয়"
          description={
            isCurrentUser
              ? 'নিজের সক্রিয় অ্যাকাউন্ট বন্ধ করা যাবে না'
              : 'নিষ্ক্রিয় করলে এই অ্যাকাউন্টে লগইন করা যাবে না'
          }
          value={isActive}
          onValueChange={setIsActive}
          disabled={isCurrentUser}
        />
      ) : (
        <AppText variant="caption" color="muted">
          নোট: ফ্রন্টএন্ড ডেমো মোডে এই পাসওয়ার্ড ও পিন ব্যবহার করে সরাসরি লগইন করা যাবে।
        </AppText>
      )}

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <AppButton
          label="বাতিল"
          variant="secondary"
          onPress={onClose}
          style={styles.half}
        />
        <AppButton
          label={isEdit ? 'আপডেট করুন' : 'সদস্য যুক্ত করুন'}
          loading={isSubmitting}
          onPress={() => void handleSubmit()}
          style={styles.half}
        />
      </View>
    </View>
  );
}

export function MemberFormSheet({
  visible,
  member,
  isCurrentUser,
  onClose,
}: MemberFormSheetProps) {
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={member ? 'সদস্যের তথ্য সম্পাদনা' : 'নতুন পারিবারিক সদস্য / কর্মী'}
    >
      {visible ? (
        <MemberFormBody
          key={member?.id ?? 'new-member'}
          member={member}
          isCurrentUser={isCurrentUser}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  half: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
