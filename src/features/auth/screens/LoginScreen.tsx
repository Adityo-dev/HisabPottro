import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Moon, Phone, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppScreen,
  AppSegmentedTabs,
  AppText,
  FormField,
  HisabPottroMark,
} from '@/components';
import { APP_CONFIG } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import { ForgotPasswordSheet } from '../components/ForgotPasswordSheet';
import { PinKeypad } from '../components/PinKeypad';
import {
  usePasswordLoginMutation,
  usePinLoginMutation,
} from '../hooks/useAuth';
import {
  loginPasswordSchema,
  loginPinSchema,
  type LoginPasswordFormValues,
} from '../schemas/auth.schema';

type LoginMethod = 'password' | 'pin';

const LOGIN_METHODS = [
  { id: 'password', label: 'পাসওয়ার্ড' },
  { id: 'pin', label: '৪ সংখ্যার পিন' },
] as const;

export function LoginScreen() {
  const router = useRouter();
  const { colors, resolvedScheme, spacing } = useAppTheme();
  const setThemeMode = useThemeStore((state) => state.setMode);
  const showToast = useUiStore((state) => state.showToast);

  const [method, setMethod] = useState<LoginMethod>('password');
  const [showPassword, setShowPassword] = useState(false);
  const [pinPhone, setPinPhone] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | undefined>(undefined);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');

  const passwordLogin = usePasswordLoginMutation();
  const pinLogin = usePinLoginMutation();

  const {
    control,
    handleSubmit,
    getValues,
    reset,
    formState: { isSubmitting },
  } = useForm<LoginPasswordFormValues>({
    resolver: zodResolver(loginPasswordSchema),
    defaultValues: {
      phone: '',
      password: '',
    },
  });

  const toggleTheme = () => {
    setThemeMode(resolvedScheme === 'dark' ? 'light' : 'dark');
  };

  const handlePasswordSubmit = handleSubmit(async (values) => {
    try {
      const session = await passwordLogin.mutateAsync(values);
      reset({ phone: '', password: '' });
      setPinValue('');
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
      setPinPhone('');
      setPinValue('');
      reset({ phone: '', password: '' });
      showToast(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, 'success');
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'পিন যাচাই করা যায়নি';
      setPinError(message);
      showToast(message, 'error');
    }
  };

  return (
    <AppScreen contentContainerStyle={styles.screenContent}>
      <View style={styles.topActions}>
        <AppIconButton
          accessibilityLabel="থিম পরিবর্তন করুন"
          variant="surface"
          onPress={toggleTheme}
          icon={
            resolvedScheme === 'dark' ? (
              <Sun size={18} strokeWidth={1.6} color={colors.textPrimary} />
            ) : (
              <Moon size={18} strokeWidth={1.6} color={colors.textPrimary} />
            )
          }
        />
      </View>

      <View style={[styles.centerWrap, { gap: spacing.xl }]}>
        <View style={[styles.brandHeader, { gap: spacing.sm }]}>
          <HisabPottroMark size={52} variant="forest" />
          <View style={[styles.brandTitles, { gap: spacing.xs }]}>
            <AppText variant="pageTitle" align="center">
              {APP_CONFIG.appNameBn}
            </AppText>
            <AppText variant="secondary" color="muted" align="center">
              আপনার দোকানের হিসাব খাতায় প্রবেশ করুন
            </AppText>
          </View>
        </View>

        <AppCard padding="lg" style={styles.authCard}>
          <View style={{ gap: spacing.lg }}>
            <AppSegmentedTabs<LoginMethod>
              options={LOGIN_METHODS}
              selectedId={method}
              onSelect={(next) => {
                setMethod(next);
                setPinError(undefined);
              }}
            />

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
                    <Phone
                      size={18}
                      strokeWidth={1.5}
                      color={colors.textMuted}
                    />
                  }
                />

                <FormField
                  control={control}
                  name="password"
                  label="পাসওয়ার্ড"
                  placeholder="পাসওয়ার্ড লিখুন"
                  secureTextEntry={!showPassword}
                  leftSlot={
                    <Lock
                      size={18}
                      strokeWidth={1.5}
                      color={colors.textMuted}
                    />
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
                        <Eye
                          size={18}
                          strokeWidth={1.5}
                          color={colors.textMuted}
                        />
                      )}
                    </Pressable>
                  }
                />

                <View style={styles.forgotRow}>
                  <AppButton
                    label="পাসওয়ার্ড ভুলে গেছেন?"
                    variant="ghost"
                    size="sm"
                    onPress={() => {
                      setForgotPhone(getValues('phone'));
                      setForgotVisible(true);
                    }}
                  />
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
                <AppInput
                  label="মোবাইল নম্বর"
                  placeholder="০১৭১১-১১২২৩৩"
                  value={pinPhone}
                  onChangeText={(text) => {
                    setPinPhone(text);
                    setPinError(undefined);
                  }}
                  keyboardType="phone-pad"
                  numericMode={{ allowDecimal: false, allowNegative: false }}
                  leftSlot={
                    <Phone
                      size={18}
                      strokeWidth={1.5}
                      color={colors.textMuted}
                    />
                  }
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
          </View>
        </AppCard>

        <AppText variant="caption" color="muted" align="center">
          অ্যাকাউন্ট লগইন ছাড়া অ্যাপের ভেতরে যাওয়া যাবে না
        </AppText>
      </View>

      <ForgotPasswordSheet
        visible={forgotVisible}
        initialPhone={forgotPhone}
        onClose={() => setForgotVisible(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topActions: {
    alignItems: 'flex-end',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  brandHeader: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
  },
  brandTitles: {
    alignItems: 'center',
  },
  authCard: {
    width: '100%',
    maxWidth: 420,
  },
  forgotRow: {
    alignItems: 'flex-end',
  },
});
