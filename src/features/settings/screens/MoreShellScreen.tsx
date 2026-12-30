import { useRouter } from 'expo-router';
import {
  BarChart3,
  Bell,
  BookOpen,
  CreditCard,
  Layers,
  LogOut,
  Mic,
  Printer,
  Settings,
  Shield,
  ShoppingBag,
  User,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppScreen,
  AppSectionHeader,
  AppSelect,
  AppText,
  ConfirmDialog,
  ListItem,
} from '@/components';
import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import { getUserRoleLabel } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import { useSessionStore } from '@/lib/stores/session.store';
import { useThemeStore, type ThemeMode } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

export function MoreShellScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const { locale, t, bi } = useTranslation();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const clearSession = useSessionStore((state) => state.clearSession);
  const showToast = useUiStore((state) => state.showToast);
  const sessionQuery = useActiveSessionQuery();

  const [logoutVisible, setLogoutVisible] = useState(false);

  const themeOptions = useMemo(
    () => [
      {
        value: 'light' as const,
        label: bi('লাইট থিম (ফরেস্ট ও ক্রিমি কাগজ)', 'Light Theme (Warm Cream)'),
      },
      {
        value: 'dark' as const,
        label: bi('ডার্ক থিম (রাতের মোড)', 'Dark Theme (Night Mode)'),
      },
      {
        value: 'system' as const,
        label: bi('ডিভাইস অনুযায়ী', 'System Default'),
      },
    ],
    [bi]
  );

  const handleConfirmLogout = () => {
    setLogoutVisible(false);
    clearSession();
    showToast(
      bi('অ্যাকাউন্ট থেকে লগআউট করা হয়েছে', 'Signed out of account'),
      'info'
    );
    router.replace(ROUTES.auth.login);
  };

  const activeUser = sessionQuery.data?.user;
  const activeShop = sessionQuery.data?.shop;

  return (
    <AppScreen
      hasTabBar
      header={
        <AppHeader
          title={t('nav.more')}
          subtitle={bi('হিসাব, রিপোর্ট ও সেটিংস', 'Accounts, reports & settings')}
        />
      }
    >
      {activeUser && activeShop ? (
        <AppCard padding="md">
          <View style={{ gap: spacing.sm }}>
            <ListItem
              title={activeUser.fullName}
              subtitle={activeShop.name}
              leftIcon={
                <User size={18} strokeWidth={1.5} color={colors.accentText} />
              }
              rightContent={
                <AppBadge
                  label={getUserRoleLabel(activeUser.role, locale)}
                  tone="accent"
                />
              }
            />
            <AppButton
              label={bi('লগআউট / অ্যাকাউন্ট পরিবর্তন', 'Sign Out / Switch Account')}
              variant="secondary"
              size="sm"
              leftIcon={
                <LogOut size={16} strokeWidth={1.5} color={colors.textPrimary} />
              }
              onPress={() => setLogoutVisible(true)}
              fullWidth
            />
          </View>
        </AppCard>
      ) : (
        <AppCard padding="md">
          <AppText variant="secondary" color="secondary">
            {bi('অ্যাকাউন্ট তথ্য পাওয়া যায়নি', 'Account details not found')}
          </AppText>
        </AppCard>
      )}

      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader title={bi('ব্যবসায়িক মডিউল', 'Business Modules')} />
        <AppCard padding="none">
          <ListItem
            title={bi('ইনভেন্টরি ও স্টক', 'Inventory & Stock')}
            subtitle={bi(
              'বর্তমান স্টক, ভ্যালুয়েশন, সমন্বয় ও ট্রান্সফার',
              'Current stock, valuation, adjustment & transfer'
            )}
            leftIcon={<Layers size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.inventory.index)}
          />
          <ListItem
            title={bi('ক্রয় ব্যবস্থাপনা', 'Purchase Management')}
            subtitle={bi(
              'সাপ্লায়ার ক্রয়, চালান ইতিহাস ও ক্রয় রিটার্ন',
              'Supplier purchases, history & purchase returns'
            )}
            leftIcon={<ShoppingBag size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.purchases.index)}
          />
          <ListItem
            title={bi('পেমেন্ট ও অ্যাকাউন্ট', 'Payments & Accounts')}
            subtitle={bi(
              'নগদ, বিকাশ, নগদ, রকেট, ব্যাংক ও কার্ড লেনদেন',
              'Cash, bKash, Nagad, Rocket, Bank & Card records'
            )}
            leftIcon={<CreditCard size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.payments.index)}
          />
          <ListItem
            title={bi('ক্যাশবুক', 'Cashbook')}
            subtitle={bi(
              'নগদ জমা, খরচ ও অ্যাকাউন্ট ব্যালেন্স',
              'Cash in, cash out & account balances'
            )}
            leftIcon={<BookOpen size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.cashbook.index)}
          />
          <ListItem
            title={bi('খরচ ব্যবস্থাপনা', 'Expenses')}
            subtitle={bi(
              'দোকানের দৈনিক ও মাসিক ব্যয়',
              'Daily & monthly store expenses'
            )}
            leftIcon={<Wallet size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.expenses.index)}
          />
          <ListItem
            title={bi('রিপোর্ট ও বিশ্লেষণ', 'Reports & Analytics')}
            subtitle={bi(
              'লাভ-ক্ষতি, বিক্রি ও স্টক রিপোর্ট',
              'Profit & loss, sales & stock reports'
            )}
            leftIcon={<BarChart3 size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.reports.index)}
          />
          <ListItem
            title={bi('রসিদ ও প্রিন্ট', 'Receipts & Print')}
            subtitle={bi(
              '৫৮ মিমি, ৮০ মিমি ও PDF রসিদ প্রিভিউ',
              '58mm, 80mm & PDF receipt preview'
            )}
            leftIcon={<Printer size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.receipts.index)}
          />
          <ListItem
            title={bi('বাংলা ভয়েস অ্যাসিস্ট্যান্ট', 'Voice Assistant')}
            subtitle={bi(
              'কথার মাধ্যমে দ্রুত হিসাব সহায়তা',
              'Quick shop insights via voice commands'
            )}
            leftIcon={<Mic size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.voiceAssistant.index)}
          />
          <ListItem
            title={bi('ইউজার ও রোল', 'Users & Roles')}
            subtitle={bi(
              'পারিবারিক সদস্য ও অনুমতি নিয়ন্ত্রণ',
              'Family members & access permissions'
            )}
            leftIcon={<Shield size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.users.index)}
          />
          <ListItem
            title={bi('নোটিফিকেশন কেন্দ্র', 'Notifications Center')}
            subtitle={bi(
              'কম স্টক, মেয়াদ ও বাকি তাগাদা সতর্কতা',
              'Low stock, expiry & due reminder alerts'
            )}
            leftIcon={<Bell size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            onPress={() => router.push(ROUTES.notifications.index)}
          />
        </AppCard>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader title={bi('অ্যাপ সেটিংস', 'App Settings')} />
        <AppCard padding="md">
          <View style={{ gap: spacing.md }}>
            <AppSelect<ThemeMode>
              label={bi('অ্যাপের রঙ ও থিম', 'Appearance & Theme')}
              value={mode}
              options={themeOptions}
              onChange={(nextMode) => {
                setMode(nextMode);
                showToast(
                  bi('থিম পরিবর্তন করা হয়েছে', 'Theme updated'),
                  'success'
                );
              }}
            />
            <ListItem
              title={bi('দোকানের তথ্য ও ব্যাকআপ', 'Shop Settings & Backup')}
              subtitle={bi(
                'দোকান প্রোফাইল, ভাষা, বিলিং নিয়ম, পাসওয়ার্ড ও রিসেট',
                'Shop profile, language, billing rules, password & reset'
              )}
              leftIcon={<Settings size={18} strokeWidth={1.5} color={colors.textSecondary} />}
              showChevron
              onPress={() => router.push(ROUTES.settings.index)}
            />
          </View>
        </AppCard>
      </View>

      <ConfirmDialog
        visible={logoutVisible}
        title={bi('লগআউট করবেন?', 'Sign Out?')}
        description={bi(
          'আপনার বর্তমান সেশন বন্ধ হবে এবং লগইন স্ক্রিনে ফিরে যাবেন।',
          'Your current session will end and you will return to the login screen.'
        )}
        confirmLabel={bi('লগআউট', 'Sign Out')}
        cancelLabel={bi('থাকুন', 'Stay')}
        destructive
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </AppScreen>
  );
}
