import {
  BarChart3,
  BookOpen,
  Mic,
  Printer,
  Settings,
  Shield,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import {
  AppCard,
  AppHeader,
  AppScreen,
  AppSectionHeader,
  AppSelect,
  ListItem,
} from '@/components';
import { useThemeStore, type ThemeMode } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

const THEME_OPTIONS = [
  { value: 'light', label: 'লাইট থিম (ফরেস্ট ও ক্রিমি কাগজ)' },
  { value: 'dark', label: 'ডার্ক থিম (রাতের মোড)' },
  { value: 'system', label: 'ডিভাইস অনুযায়ী' },
] as const;

export function MoreShellScreen() {
  const { colors, spacing } = useAppTheme();
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const showToast = useUiStore((state) => state.showToast);

  const handleModulePress = (name: string) => {
    showToast(`${name} মডিউল পরবর্তী ধাপে যুক্ত হবে`, 'info');
  };

  return (
    <AppScreen
      hasTabBar
      header={<AppHeader title="আরও" subtitle="হিসাব, রিপোর্ট ও সেটিংস" />}
    >
      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader title="ব্যবসায়িক মডিউল" />
        <AppCard padding="none">
          <ListItem
            title="ক্যাশবুক"
            subtitle="নগদ জমা, খরচ ও অ্যাকাউন্ট ব্যালেন্স"
            leftIcon={<BookOpen size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => handleModulePress('ক্যাশবুক')}
          />
          <ListItem
            title="খরচ ব্যবস্থাপনা"
            subtitle="দোকানের দৈনিক ও মাসিক ব্যয়"
            leftIcon={<Wallet size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => handleModulePress('খরচ')}
          />
          <ListItem
            title="রিপোর্ট ও বিশ্লেষণ"
            subtitle="লাভ-ক্ষতি, বিক্রি ও স্টক রিপোর্ট"
            leftIcon={<BarChart3 size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => handleModulePress('রিপোর্ট')}
          />
          <ListItem
            title="রসিদ ও প্রিন্ট"
            subtitle="58mm, 80mm ও PDF রসিদ প্রিভিউ"
            leftIcon={<Printer size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => handleModulePress('রসিদ ও প্রিন্ট')}
          />
          <ListItem
            title="বাংলা ভয়েস অ্যাসিস্ট্যান্ট"
            subtitle="কথার মাধ্যমে দ্রুত হিসাব সহায়তা"
            leftIcon={<Mic size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            showBottomDivider
            onPress={() => handleModulePress('ভয়েস অ্যাসিস্ট্যান্ট')}
          />
          <ListItem
            title="ইউজার ও রোল"
            subtitle="পারিবারিক সদস্য ও অনুমতি নিয়ন্ত্রণ"
            leftIcon={<Shield size={18} strokeWidth={1.5} color={colors.textSecondary} />}
            showChevron
            onPress={() => handleModulePress('ইউজার ও রোল')}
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
              subtitle="Phase 7-এ যুক্ত হবে"
              leftIcon={<Settings size={18} strokeWidth={1.5} color={colors.textSecondary} />}
              showChevron
              onPress={() => handleModulePress('সেটিংস')}
            />
          </View>
        </AppCard>
      </View>
    </AppScreen>
  );
}
