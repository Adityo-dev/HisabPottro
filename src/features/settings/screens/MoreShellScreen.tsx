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
import React, { useState } from 'react';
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
import { USER_ROLE_LABELS } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useSessionStore } from '@/lib/stores/session.store';
import { useThemeStore, type ThemeMode } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

const THEME_OPTIONS = [
  { value: 'light', label: 'লাইট থিম (ফরেস্ট ও ক্রিমি কাগজ)' },
  { value: 'dark', label: 'ডার্ক থিম (রাতের মোড)' },
  { value: 'system', label: 'ডিভাইস অনুযায়ী' },
] as const;

export function MoreShellScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const clearSession = useSessionStore((state) => state.clearSession);
  const showToast = useUiStore((state) => state.showToast);
  const sessionQuery = useActiveSessionQuery();

  const [logoutVisible, setLogoutVisible] = useState(false);

  const handleConfirmLogout = () => {
    setLogoutVisible(false);
    clearSession();
    showToast('অ্যাকাউন্ট থেকে লগআউট করা হয়েছে', 'info');
    router.replace(ROUTES.auth.login);
  };

  const activeUser = sessionQuery.data?.user;
  const activeShop = sessionQuery.data?.shop;

  return (
    <AppScreen
      hasTabBar
      header={<AppHeader title="আরও" subtitle="হিসাব, রিপোর্ট ও সেটিংস" />}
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
                  label={USER_ROLE_LABELS[activeUser.role]}
                  tone="accent"
                />
              }
            />
            <AppButton
              label="লগআউট / অ্যাকাউন্ট পরিবর্তন"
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
            অ্যাকাউন্ট তথ্য পাওয়া যায়নি
          </AppText>
        </AppCard>
      )}

      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader title="ব্যবসায়িক মডিউল" />
        <AppCard padding="none">
          <ListItem
            title="ইনভেন্টরি ও স্টক"
            subtitle="বর্তমান স্টক, ভ্যালুয়েশন, সমন্বয় ও ট্রান্সফার"
            leftIcon={<Layers size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.inventory.index)}
          />
          <ListItem
            title="ক্রয় ব্যবস্থাপনা"
            subtitle="সাপ্লায়ার ক্রয়, চালান ইতিহাস ও ক্রয় রিটার্ন"
            leftIcon={<ShoppingBag size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.purchases.index)}
          />
          <ListItem
            title="পেমেন্ট ও অ্যাকাউন্ট"
            subtitle="নগদ, বিকাশ, নগদ, রকেট, ব্যাংক ও কার্ড লেনদেন"
            leftIcon={<CreditCard size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.payments.index)}
          />
          <ListItem
            title="ক্যাশবুক"
            subtitle="নগদ জমা, খরচ ও অ্যাকাউন্ট ব্যালেন্স"
            leftIcon={<BookOpen size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.cashbook.index)}
          />
          <ListItem
            title="খরচ ব্যবস্থাপনা"
            subtitle="দোকানের দৈনিক ও মাসিক ব্যয়"
            leftIcon={<Wallet size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.expenses.index)}
          />
          <ListItem
            title="রিপোর্ট ও বিশ্লেষণ"
            subtitle="লাভ-ক্ষতি, বিক্রি ও স্টক রিপোর্ট"
            leftIcon={<BarChart3 size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.reports.index)}
          />
          <ListItem
            title="রসিদ ও প্রিন্ট"
            subtitle="৫৮ মিমি, ৮০ মিমি ও PDF রসিদ প্রিভিউ"
            leftIcon={<Printer size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.receipts.index)}
          />
          <ListItem
            title="বাংলা ভয়েস অ্যাসিস্ট্যান্ট"
            subtitle="কথার মাধ্যমে দ্রুত হিসাব সহায়তা"
            leftIcon={<Mic size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.voiceAssistant.index)}
          />
          <ListItem
            title="ইউজার ও রোল"
            subtitle="পারিবারিক সদস্য ও অনুমতি নিয়ন্ত্রণ"
            leftIcon={<Shield size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => router.push(ROUTES.users.index)}
          />
          <ListItem
            title="নোটিফিকেশন কেন্দ্র"
            subtitle="কম স্টক, মেয়াদ ও বাকি তাগাদা সতর্কতা"
            leftIcon={<Bell size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            onPress={() => router.push(ROUTES.notifications.index)}
          />
        </AppCard>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader title="অ্যাপ সেটিংস" />
        <AppCard padding="md">
          <View style={{ gap: spacing.md }}>
            <AppSelect<ThemeMode>
              label="অ্যাপের রঙ ও থিম"
              value={mode}
              options={THEME_OPTIONS}
              onChange={(nextMode) => {
                setMode(nextMode);
                showToast('থিম পরিবর্তন করা হয়েছে', 'success');
              }}
            />
            <ListItem
              title="দোকানের তথ্য ও ব্যাকআপ"
              subtitle="দোকান প্রোফাইল, বিলিং নিয়ম, পাসওয়ার্ড ও রিসেট"
              leftIcon={<Settings size={18} strokeWidth={1.5} color={colors.textSecondary} />}
              showChevron
              onPress={() => router.push(ROUTES.settings.index)}
            />
          </View>
        </AppCard>
      </View>

      <ConfirmDialog
        visible={logoutVisible}
        title="লগআউট করবেন?"
        description="আপনার বর্তমান সেশন বন্ধ হবে এবং লগইন স্ক্রিনে ফিরে যাবেন।"
        confirmLabel="লগআউট"
        cancelLabel="থাকুন"
        destructive
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </AppScreen>
  );
}
