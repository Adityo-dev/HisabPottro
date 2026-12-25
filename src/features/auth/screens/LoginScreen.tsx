import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Moon, Phone, Sun, UserCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  AppSectionHeader,
  AppText,
  FilterBar,
  FormField,
  HisabPottroMark,
  LoadingState,
} from '@/components';
import { APP_CONFIG, USER_ROLE_LABELS } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import { ForgotPasswordSheet } from '../components/ForgotPasswordSheet';
import { PinKeypad } from '../components/PinKeypad';
import {
  useDemoAccountsQuery,
  usePasswordLoginMutation,
  usePinLoginMutation,
} from '../hooks/useAuth';
import {
  loginPasswordSchema,
  loginPinSchema,
  type LoginPasswordFormValues,
} from '../schemas/auth.schema';
import type { DemoAccountSummary } from '../types/auth.types';

type LoginMethod = 'password' | 'pin';

const LOGIN_METHODS = [
  { id: 'password', label: 'পাসওয়ার্ড দিয়ে' },
  { id: 'pin', label: '৪ সংখ্যার পিন' },
] as const;

export function LoginScreen() {
  const router = useRouter();
  const { colors, radius, resolvedScheme, spacing } = useAppTheme();
  const setThemeMode = useThemeStore((state) => state.setMode);
  const showToast = useUiStore((state) => state.showToast);

  const [method, setMethod] = useState<LoginMethod>('password');
  const [showPassword, setShowPassword] = useState(false);
  const [pinPhone, setPinPhone] = useState('01711112233');
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | undefined>(undefined);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('01711112233');

  const demoAccountsQuery = useDemoAccountsQuery();
  const passwordLogin = usePasswordLoginMutation();
  const pinLogin = usePinLoginMutation();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting },
  } = useForm<LoginPasswordFormValues>({
    resolver: zodResolver(loginPasswordSchema),
    defaultValues: {
      phone: '01711112233',
      password: '',
    },
  });

  const toggleTheme = () => {
    const next = resolvedScheme === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
  };

  const handlePasswordSubmit = handleSubmit(async (values) => {
    try {
      const session = await passwordLogin.mutateAsync(values);
      showToast(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, 'success');
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'লগইন সম্পন্ন করা যায়নি';
      showToast(message, 'error');
    }
  });

  const handlePinSubmit = async () => {
    const parsed = loginPinSchema.safeParse({
      phone: pinPhone,
      pin: pinValue,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setPinError(firstIssue?.message ?? 'সঠিক তথ্য দিন');
      return;
    }

    setPinError(undefined);
    try {
      const session = await pinLogin.mutateAsync(parsed.data);
      showToast(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, 'success');
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'পিন যাচাই করা যায়নি';
      setPinError(message);
      showToast(message, 'error');
    }
  };

  const handleSelectDemoAccount = (account: DemoAccountSummary) => {
    setValue('phone', account.user.phone, { shouldValidate: true });
    setValue('password', account.demoPassword, { shouldValidate: true });
    setPinPhone(account.user.phone);
    setPinValue(account.demoPin);
    setPinError(undefined);
    showToast(`${account.user.fullName}-এর তথ্য বসানো হয়েছে`, 'info');
  };

  return (
    <AppScreen
      padded={false}
      backgroundColor={colors.heroBg}
      contentContainerStyle={styles.scrollContent}
    >
      <View
        style={[
          styles.heroBand,
          {
            backgroundColor: colors.heroBg,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            paddingBottom: spacing.xxl,
            gap: spacing.md,
          },
        ]}
      >
        <View style={styles.topBar}>
          <View style={[styles.brandRow, { gap: spacing.sm }]}>
            <View
              style={[
                styles.logoFrame,
                {
                  backgroundColor: colors.heroSurface,
                  borderColor: colors.heroBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <HisabPottroMark size={38} variant="forest" />
            </View>
            <View>
              <AppText variant="title" style={{ color: colors.heroText }}>
                {APP_CONFIG.appNameBn}
              </AppText>
              <AppText variant="caption" style={{ color: colors.heroTextMuted }}>
                পারিবারিক দোকান ব্যবস্থাপনা
              </AppText>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="থিম পরিবর্তন করুন"
            onPress={toggleTheme}
            style={[
              styles.themeBtn,
              {
                backgroundColor: colors.heroSurface,
                borderColor: colors.heroBorder,
                borderRadius: radius.md,
              },
            ]}
          >
            {resolvedScheme === 'dark' ? (
              <Sun size={18} strokeWidth={1.6} color={colors.heroText} />
            ) : (
              <Moon size={18} strokeWidth={1.6} color={colors.heroText} />
            )}
          </Pressable>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="pageTitle" style={{ color: colors.heroText }}>
            অ্যাকাউন্টে প্রবেশ
          </AppText>
          <AppText variant="secondary" style={{ color: colors.heroTextMuted }}>
            আপনার মোবাইল নম্বর অথবা ৪ সংখ্যার দ্রুত পিন ব্যবহার করুন
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.sheetBody,
          {
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.md,
            borderTopRightRadius: radius.md,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            paddingBottom: spacing.xxxl,
            gap: spacing.lg,
          },
        ]}
      >
        <FilterBar<LoginMethod>
          options={LOGIN_METHODS}
          selectedId={method}
          onSelect={(next) => {
            setMethod(next);
            setPinError(undefined);
          }}
        />

        <AppCard padding="md">
          {method === 'password' ? (
            <View style={{ gap: spacing.md }}>
              <FormField
                control={control}
                name="phone"
                label="মোবাইল নম্বর"
                placeholder="০১৭১১-১১২২৩৩"
                keyboardType="phone-pad"
                numericMode={{ allowDecimal: false, allowNegative: false }}
                leftSlot={
                  <Phone size={18} strokeWidth={1.5} color={colors.textMuted} />
                }
              />

              <FormField
                control={control}
                name="password"
                label="পাসওয়ার্ড"
                placeholder="পাসওয়ার্ড লিখুন"
                secureTextEntry={!showPassword}
                leftSlot={
                  <Lock size={18} strokeWidth={1.5} color={colors.textMuted} />
                }
                rightSlot={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'
                    }
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                  >
                    {showPassword ? (
                      <EyeOff
                        size={18}
                        strokeWidth={1.5}
                        color={colors.textMuted}
                      />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} color={colors.textMuted} />
                    )}
                  </Pressable>
                }
              />

              <View style={styles.forgotRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setForgotPhone(getValues('phone'));
                    setForgotVisible(true);
                  }}
                  hitSlop={8}
                >
                  <AppText variant="secondary" color="accent" weight="medium">
                    পাসওয়ার্ড ভুলে গেছেন?
                  </AppText>
                </Pressable>
              </View>

              <AppButton
                label="প্রবেশ করুন"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting || passwordLogin.isPending}
                onPress={handlePasswordSubmit}
              />
            </View>
          ) : (
            <View style={{ gap: spacing.md }}>
              <FormFieldCompatPhone
                value={pinPhone}
                onChangeText={(text) => {
                  setPinPhone(text);
                  setPinError(undefined);
                }}
                iconColor={colors.textMuted}
              />
              <PinKeypad
                pin={pinValue}
                onPinChange={(next) => {
                  setPinValue(next);
                  setPinError(undefined);
                }}
                onSubmit={handlePinSubmit}
                loading={pinLogin.isPending}
                errorText={pinError}
              />
            </View>
          )}
        </AppCard>

        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader title="ডেমো পারিবারিক অ্যাকাউন্ট" />
          <AppCard padding="sm">
            {demoAccountsQuery.isLoading ? (
              <LoadingState label="ডেমো অ্যাকাউন্ট লোড হচ্ছে" />
            ) : (
              <View style={{ gap: spacing.xs }}>
                {(demoAccountsQuery.data ?? []).map((account, index, list) => {
                  const isLast = index === list.length - 1;
                  const roleLabel = USER_ROLE_LABELS[account.user.role];
                  return (
                    <Pressable
                      key={account.user.id}
                      accessibilityRole="button"
                      onPress={() => handleSelectDemoAccount(account)}
                      style={({ pressed }) => [
                        styles.demoRow,
                        {
                          padding: spacing.md,
                          borderRadius: radius.sm,
                          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                          backgroundColor: pressed
                            ? colors.surfaceRaised
                            : 'transparent',
                          gap: spacing.sm,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.demoIcon,
                          {
                            backgroundColor: colors.surfaceRaised,
                            borderRadius: radius.md,
                          },
                        ]}
                      >
                        <UserCheck
                          size={18}
                          strokeWidth={1.5}
                          color={colors.accentText}
                        />
                      </View>
                      <View style={styles.demoInfo}>
                        <View style={[styles.demoTop, { gap: spacing.sm }]}>
                          <AppText variant="body" weight="medium" numberOfLines={1}>
                            {account.user.fullName}
                          </AppText>
                          <AppBadge label={roleLabel} tone="accent" />
                        </View>
                        <AppText variant="caption" color="muted" numberOfLines={1}>
                          {account.shop.name} · {toBengaliDigits(account.user.phone)}
                        </AppText>
                        <AppText variant="caption" color="secondary" tabular>
                          পাসওয়ার্ড: {account.demoPassword} · পিন: {toBengaliDigits(account.demoPin)}
                        </AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </AppCard>
        </View>
      </View>

      <ForgotPasswordSheet
        visible={forgotVisible}
        initialPhone={forgotPhone}
        onClose={() => setForgotVisible(false)}
      />
    </AppScreen>
  );
}

function FormFieldCompatPhone({
  value,
  onChangeText,
  iconColor,
}: {
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  readonly iconColor: string;
}) {
  return (
    <AppInput
      label="মোবাইল নম্বর"
      placeholder="০১৭১১-১১২২৩৩"
      value={value}
      onChangeText={onChangeText}
      keyboardType="phone-pad"
      numericMode={{ allowDecimal: false, allowNegative: false }}
      leftSlot={<Phone size={18} strokeWidth={1.5} color={iconColor} />}
    />
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 0,
    gap: 0,
  },
  heroBand: {
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    marginTop: -12,
    flex: 1,
  },
  forgotRow: {
    alignItems: 'flex-end',
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  demoIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoInfo: {
    flex: 1,
    gap: 2,
  },
  demoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
});
