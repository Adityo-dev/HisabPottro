import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppBottomSheet, AppButton, AppText } from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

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

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('পাসওয়ার্ড বা পিন পুনরুদ্ধার', 'Recover Password or PIN')}
    >
      <View style={[styles.content, { gap: spacing.md, paddingBottom: spacing.lg }]}>
        <AppText variant="body" color="primary">
          {bi(
            'অ্যাকাউন্টের নিরাপত্তার জন্য সার্ভার থেকে সরাসরি পাসওয়ার্ড রিসেট করা হয় না।',
            'For account security, unauthenticated password resets are disabled.'
          )}
        </AppText>

        <AppText variant="secondary" color="secondary">
          {bi(
            '• স্টাফ/ক্যাশিয়ার হলে আপনার দোকানের মালিক বা অ্যাডমিনকে বলুন — তারা "স্টাফ ও রোল" সেকশন থেকে নতুন পাসওয়ার্ড/পিন সেট করে দিতে পারবেন।\n• লগইন অবস্থায় থাকলে সেটিংস → "পাসওয়ার্ড ও পিন পরিবর্তন" থেকে নিজেই পরিবর্তন করতে পারবেন।',
            '• Staff or cashiers: ask your shop owner or admin to reset your credentials from Staff & Roles.\n• Already signed in: update them anytime from Settings → Change Password & PIN.'
          )}
        </AppText>

        {initialPhone ? (
          <AppText variant="caption" color="muted">
            {bi(`মোবাইল নম্বর: ${initialPhone}`, `Phone: ${initialPhone}`)}
          </AppText>
        ) : null}

        <AppButton
          label={t('common.close')}
          variant="primary"
          onPress={onClose}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
  },
});
