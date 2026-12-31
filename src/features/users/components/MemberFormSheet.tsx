import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSelect,
  AppSwitch,
  AppText,
} from '@/components';
import { getUserRoleLabel, type UserRole } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import {
  useCreateMemberMutation,
  useUpdateMemberMutation,
} from '../hooks/useUsers';
import {
  memberEditFormSchema,
  memberFormSchema,
  USER_ROLE_VALUES,
} from '../schemas/user.schema';
import type { TeamMemberItem } from '../types/user.types';

export interface MemberFormSheetProps {
  readonly visible: boolean;
  readonly member: TeamMemberItem | null;
  readonly isCurrentUser: boolean;
  readonly onClose: () => void;
}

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
  const { locale, t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const createMutation = useCreateMemberMutation();
  const updateMutation = useUpdateMemberMutation();

  const roleOptions = useMemo(
    () =>
      USER_ROLE_VALUES.map((r) => ({
        value: r,
        label: getUserRoleLabel(r, locale),
      })),
    [locale]
  );

  const isEdit = Boolean(member);
  const [fullName, setFullName] = useState(member?.fullName ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [role, setRole] = useState<UserRole>(member?.role ?? 'cashier');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [errors, setErrors] = useState<FormErrors>({});

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async () => {
    const schema = isEdit ? memberEditFormSchema : memberFormSchema;
    const parsed = schema.safeParse({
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
          ...(parsed.data.password ? { password: parsed.data.password } : {}),
          ...(parsed.data.pin ? { pin: parsed.data.pin } : {}),
          isActive: parsed.data.isActive,
        });
        showToast(bi('সদস্যের তথ্য আপডেট হয়েছে', 'Member updated'), 'success');
      } else {
        await createMutation.mutateAsync({
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          role: parsed.data.role,
          password: parsed.data.password,
          pin: parsed.data.pin,
        });
        showToast(bi('নতুন সদস্য যুক্ত করা হয়েছে', 'Member added'), 'success');
      }
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : bi('সদস্য সংরক্ষণ করা যায়নি', 'Could not save member'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <AppInput
        label={bi('সদস্যের পুরো নাম', 'Full Name')}
        placeholder={bi('যেমন: তানভীর আহমেদ', 'e.g. Tanvir Ahmed')}
        value={fullName}
        onChangeText={setFullName}
        errorText={errors.fullName}
      />

      <AppInput
        label={bi('মোবাইল নম্বর', 'Mobile Number')}
        placeholder={digits('01711112233')}
        value={phone}
        onChangeText={setPhone}
        numericMode={{ allowDecimal: false }}
        maxLength={14}
        errorText={errors.phone}
      />

      <AppSelect<UserRole>
        label={bi('দায়িত্ব ও রোল', 'Role')}
        value={role}
        options={roleOptions}
        onChange={setRole}
      />

      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={styles.half}>
          <AppInput
            label={
              isEdit
                ? bi('নতুন পাসওয়ার্ড (ঐচ্ছিক)', 'New Password (Optional)')
                : bi('লগইন পাসওয়ার্ড', 'Login Password')
            }
            placeholder={
              isEdit
                ? bi('না বদলালে খালি রাখুন', 'Leave blank to keep')
                : bi('কমপক্ষে ৮ অক্ষর', 'Min 8 characters')
            }
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            errorText={errors.password}
          />
        </View>
        <View style={styles.half}>
          <AppInput
            label={
              isEdit
                ? bi('নতুন পিন (ঐচ্ছিক)', 'New PIN (Optional)')
                : bi('৪ সংখ্যার পিন', '4-Digit PIN')
            }
            placeholder={isEdit ? bi('খালি রাখুন', 'Keep current') : digits('1234')}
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
          label={bi('সদস্য অ্যাকাউন্ট সক্রিয়', 'Member Account Active')}
          description={
            isCurrentUser
              ? bi(
                  'নিজের সক্রিয় অ্যাকাউন্ট বন্ধ করা যাবে না',
                  'Cannot deactivate your own active account'
                )
              : bi(
                  'নিষ্ক্রিয় করলে এই অ্যাকাউন্টে লগইন করা যাবে না',
                  'Inactive members cannot sign in'
                )
          }
          value={isActive}
          onValueChange={setIsActive}
          disabled={isCurrentUser}
        />
      ) : (
        <AppText variant="caption" color="muted">
          {bi(
            'নিরাপত্তার জন্য পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের এবং ৪ সংখ্যার পিন দিতে হবে।',
            'For security, set an 8+ character password and a 4-digit PIN.'
          )}
        </AppText>
      )}

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <AppButton
          label={t('common.cancel')}
          variant="secondary"
          onPress={onClose}
          style={styles.half}
        />
        <AppButton
          label={
            isEdit
              ? bi('আপডেট করুন', 'Update Member')
              : bi('সদস্য যুক্ত করুন', 'Add Member')
          }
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
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={
        member
          ? bi('সদস্যের তথ্য সম্পাদনা', 'Edit Team Member')
          : bi('নতুন পারিবারিক সদস্য / কর্মী', 'New Family Member / Staff')
      }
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
