import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Moon, Phone, Store, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppScreen,
  AppSegmentedTabs,
  AppText,
  FormField,
  HisabPottroMark,
  ListItem,
  LoginHeroIllustration,
} from '@/components';
import { getUserRoleLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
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
import { ShopSelectionRequiredError } from '../repository/authRepository';
import {
  loginPasswordSchema,
  loginPinSchema,
  type LoginPasswordFormValues,
} from '../schemas/auth.schema';
import type { ShopSelectionOption } from '../types/auth.types';

type LoginMethod = 'password' | 'pin';

type PendingLoginCredentials =
  | { readonly mode: 'password'; readonly phone: string; readonly password: string }
  | { readonly mode: 'pin'; readonly phone: string; readonly pin: string };

export function LoginScreen() {
  const router = useRouter();
  const { colors, resolvedScheme, spacing } = useAppTheme();
  const { bi, t } = useTranslation();
  const setThemeMode = useThemeStore((state) => state.setMode);
  const showToast = useUiStore((state) => state.showToast);

  const loginMethods = [
    { id: 'password' as const, label: t('auth.passwordTab') },
    { id: 'pin' as const, label: t('auth.pinTab') },
  ] as const;

  const [method, setMethod] = useState<LoginMethod>('password');
  const [showPassword, setShowPassword] = useState(false);
  const [pinPhone, setPinPhone] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [pinError, setPinError] = useState<string | undefined>(undefined);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');
  const [shopChoices, setShopChoices] = useState<readonly ShopSelectionOption[]>([]);
  const [pendingCredentials, setPendingCredentials] =
    useState<PendingLoginCredentials | null>(null);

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
      showToast(
        bi(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, `Signed in to ${session.shop.name}`),
        'success'
      );
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      if (error instanceof ShopSelectionRequiredError) {
        setPendingCredentials({
          mode: 'password',
          phone: values.phone,
          password: values.password,
        });
        setShopChoices(error.shops);
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : bi('লগইন সম্পন্ন করা যায়নি', 'Sign in failed');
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
      setPinError(firstIssue?.message ?? bi('সঠিক তথ্য দিন', 'Enter valid details'));
      return;
    }

    setPinError(undefined);
    try {
      const session = await pinLogin.mutateAsync(parsed.data);
      setPinPhone('');
      setPinValue('');
      reset({ phone: '', password: '' });
      showToast(
        bi(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, `Signed in to ${session.shop.name}`),
        'success'
      );
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      if (error instanceof ShopSelectionRequiredError) {
        setPendingCredentials({
          mode: 'pin',
          phone: parsed.data.phone,
          pin: parsed.data.pin,
        });
        setShopChoices(error.shops);
        return;
      }
      const message =
        error instanceof Error
          ? error.message
          : bi('পিন যাচাই করা যায়নি', 'PIN verification failed');
      setPinError(message);
      showToast(message, 'error');
    }
  };

  const handleSelectShop = async (shopId: string) => {
    if (!pendingCredentials) {
      return;
    }
    try {
      const session =
        pendingCredentials.mode === 'password'
          ? await passwordLogin.mutateAsync({
              phone: pendingCredentials.phone,
              password: pendingCredentials.password,
              shopId,
            })
          : await pinLogin.mutateAsync({
              phone: pendingCredentials.phone,
              pin: pendingCredentials.pin,
              shopId,
            });
      setShopChoices([]);
      setPendingCredentials(null);
      setPinPhone('');
      setPinValue('');
      reset({ phone: '', password: '' });
      showToast(
        bi(`${session.shop.name}-এ প্রবেশ সম্পন্ন`, `Signed in to ${session.shop.name}`),
        'success'
      );
      router.replace(ROUTES.tabs.dashboard);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : bi('দোকান নির্বাচন সম্পন্ন হয়নি', 'Failed to sign in to selected shop');
      showToast(message, 'error');
    }
  };

  return (
    <AppScreen
      padded={false}
      backgroundColor={colors.heroBg}
      contentContainerStyle={styles.screenContent}
    >
      <View style={styles.pageShell}>
        <View
          style={[
            styles.heroCanopy,
            {
              backgroundColor: colors.heroBg,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.lg,
              paddingBottom: spacing.xxl + spacing.md,
            },
          ]}
        >
          <View style={styles.heroInner}>
            <View style={styles.topRow}>
              <View style={[styles.brandCluster, { gap: spacing.md }]}>
                <HisabPottroMark size={38} variant="hero" />
                <View>
                  <AppText
                    variant="subhead"
                    weight="semibold"
                    style={{ color: colors.heroText }}
                  >
                    {t('common.appName')}
                  </AppText>
                  <AppText
                    variant="caption"
                    style={{ color: colors.heroTextMuted }}
                  >
                    {t('common.tagline')}
                  </AppText>
                </View>
              </View>

              <AppIconButton
                accessibilityLabel={bi('থিম পরিবর্তন করুন', 'Toggle theme')}
                variant="hero"
                size={36}
                onPress={toggleTheme}
                icon={
                  resolvedScheme === 'dark' ? (
                    <Sun size={16} strokeWidth={1.5} color={colors.heroText} />
                  ) : (
                    <Moon size={16} strokeWidth={1.5} color={colors.heroText} />
                  )
                }
              />
            </View>

            <LoginHeroIllustration />

            <View style={[styles.heroHeadlineWrap, { gap: 4 }]}>
              <AppText
                variant="title"
                weight="semibold"
                align="center"
                style={{ color: colors.heroText }}
              >
                {t('auth.heroHeadline')}
              </AppText>
              <AppText
                variant="caption"
                align="center"
                style={{ color: colors.heroTextMuted }}
              >
                {t('auth.heroSubheadline')}
              </AppText>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.sheetOverlap,
            {
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.xl,
              marginTop: -spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <AppCard padding="lg" style={styles.authCard}>
            <View style={{ gap: spacing.lg }}>
              <AppSegmentedTabs<LoginMethod>
                options={loginMethods}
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
                    label={t('auth.phoneLabel')}
                    placeholder={bi('০১৭১১-১১২২৩৩', '01711-112233')}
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
                    label={t('auth.passwordLabel')}
                    placeholder={t('auth.passwordPlaceholder')}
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
                          showPassword
                            ? bi('পাসওয়ার্ড লুকান', 'Hide password')
                            : bi('পাসওয়ার্ড দেখুন', 'Show password')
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
                      label={t('auth.forgotPassword')}
                      variant="ghost"
                      size="sm"
                      onPress={() => {
                        setForgotPhone(getValues('phone'));
                        setForgotVisible(true);
                      }}
                    />
                  </View>

                  <AppButton
                    label={t('auth.loginButton')}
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
                    label={t('auth.phoneLabel')}
                    placeholder={bi('০১৭১১-১১২২৩৩', '01711-112233')}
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
            {t('auth.loginFooter')}
          </AppText>
        </View>
      </View>

      <ForgotPasswordSheet
        visible={forgotVisible}
        initialPhone={forgotPhone}
        onClose={() => setForgotVisible(false)}
      />

      <AppBottomSheet
        visible={shopChoices.length > 0}
        onClose={() => {
          setShopChoices([]);
          setPendingCredentials(null);
        }}
        title={bi('দোকান নির্বাচন করুন', 'Select Your Shop')}
      >
        <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
          <AppText variant="secondary" color="secondary">
            {bi(
              'এই মোবাইল নম্বরে একাধিক দোকান যুক্ত আছে। যে দোকানে প্রবেশ করতে চান সেটি নির্বাচন করুন।',
              'Multiple shops are linked to this mobile number. Select a shop to continue.'
            )}
          </AppText>
          {shopChoices.map((choice) => (
            <ListItem
              key={choice.shopId}
              title={choice.shopName}
              subtitle={getUserRoleLabel(choice.role)}
              leftIcon={<Store size={18} strokeWidth={1.5} color={colors.accent} />}
              onPress={() => {
                void handleSelectShop(choice.shopId);
              }}
            />
          ))}
        </View>
      </AppBottomSheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flexGrow: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  pageShell: {
    flexGrow: 1,
    width: '100%',
  },
  heroCanopy: {
    width: '100%',
    alignItems: 'center',
  },
  heroInner: {
    width: '100%',
    maxWidth: 420,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroHeadlineWrap: {
    alignItems: 'center',
  },
  sheetOverlap: {
    width: '100%',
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
