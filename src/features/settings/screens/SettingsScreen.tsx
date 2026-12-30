import { useQueryClient } from '@tanstack/react-query';
import {
  DatabaseBackup,
  Edit3,
  Globe,
  KeyRound,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Store,
  Upload,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppInput,
  AppScreen,
  AppSectionHeader,
  AppSegmentedTabs,
  AppSelect,
  AppSwitch,
  AppText,
  ConfirmDialog,
  ErrorState,
  LoadingState,
} from '@/components';
import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import { usePermission } from '@/features/users/hooks/usePermission';
import { USER_ROLE_LABELS } from '@/lib/constants/app';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';
import { type ThemeMode, useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseBilingualNumber, toBengaliDigits } from '@/lib/utils/digits';

import { ChangePasswordSheet } from '../components/ChangePasswordSheet';
import { ShopSetupSheet } from '../components/ShopSetupSheet';
import {
  useResetDemoDatabaseMutation,
  useSettingsOverviewQuery,
  useUpdateShopConfigMutation,
} from '../hooks/useSettings';
import { settingsRepository } from '../repository/settingsRepository';

const THEME_OPTIONS = [
  { value: 'light', label: 'লাইট থিম (ফরেস্ট ও ক্রিমি কাগজ)' },
  { value: 'dark', label: 'ডার্ক থিম (রাতের মোড)' },
  { value: 'system', label: 'ডিভাইস অনুযায়ী' },
] as const;

const LOCALE_TABS = [
  { id: 'bn', label: 'বাংলা (ডিফল্ট)' },
  { id: 'en', label: 'English (বিকল্প)' },
] as const;

const RECEIPT_WIDTH_TABS = [
  { id: '58', label: '৫৮ মিমি রসিদ' },
  { id: '80', label: '৮০ মিমি রসিদ' },
] as const;

export function SettingsScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const mode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const currentShopId = useSessionStore((s) => s.currentShopId);
  const setShop = useSessionStore((s) => s.setShop);
  const locale = useSessionStore((s) => s.locale);
  const setLocale = useSessionStore((s) => s.setLocale);

  const prefs = useNotificationStore((s) => s.preferences);
  const setPref = useNotificationStore((s) => s.setPreference);

  const sessionQuery = useActiveSessionQuery();
  const overviewQuery = useSettingsOverviewQuery();
  const updateConfigMutation = useUpdateShopConfigMutation();
  const resetDbMutation = useResetDemoDatabaseMutation();
  const permission = usePermission();

  const [shopSheetMode, setShopSheetMode] = useState<'edit' | 'create' | null>(
    null
  );
  const [passwordSheetOpen, setPasswordSheetOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [taxDraft, setTaxDraft] = useState<string | null>(null);

  const canManage = permission.can('settings.manage');
  const data = overviewQuery.data;
  const activeUser = sessionQuery.data?.user;

  const displayedTax =
    taxDraft !== null
      ? taxDraft
      : toBengaliDigits(data?.config.defaultTaxPercent ?? 0);

  const saveConfigUpdate = async (
    patch: Partial<{
      allowNegativeStock: boolean;
      defaultTaxPercent: number;
      roundToTaka: boolean;
      receiptWidthMm: 58 | 80;
      voiceAssistantEnabled: boolean;
    }>
  ) => {
    if (!data) return;
    if (!canManage) {
      showToast('সেটিংস পরিবর্তনের জন্য মালিক বা অ্যাডমিন অনুমতি প্রয়োজন', 'warning');
      return;
    }

    try {
      await updateConfigUpdate(patch, data.config);
      showToast('সেটিংস সংরক্ষিত হয়েছে', 'success');
    } catch {
      showToast('সেটিংস সংরক্ষণ করা যায়নি', 'error');
    }
  };

  async function updateConfigUpdate(
    patch: Partial<{
      allowNegativeStock: boolean;
      defaultTaxPercent: number;
      roundToTaka: boolean;
      receiptWidthMm: 58 | 80;
      voiceAssistantEnabled: boolean;
    }>,
    current: NonNullable<typeof data>['config']
  ) {
    await updateConfigMutation.mutateAsync({
      shopId: current.shopId,
      allowNegativeStock:
        patch.allowNegativeStock ?? current.allowNegativeStock,
      defaultTaxPercent: patch.defaultTaxPercent ?? current.defaultTaxPercent,
      roundToTaka: patch.roundToTaka ?? current.roundToTaka,
      receiptWidthMm: patch.receiptWidthMm ?? current.receiptWidthMm,
      voiceAssistantEnabled:
        patch.voiceAssistantEnabled ?? current.voiceAssistantEnabled,
    });
  }

  const handleSaveTax = async () => {
    if (!data) return;
    const parsed = parseBilingualNumber(displayedTax);
    if (parsed === null || parsed < 0 || parsed > 50) {
      showToast('সঠিক ভ্যাট হার দিন (০% থেকে ৫০%)', 'warning');
      return;
    }
    await saveConfigUpdate({ defaultTaxPercent: parsed });
    setTaxDraft(null);
  };

  const handleExportBackup = async () => {
    if (!data) return;
    try {
      const json = await settingsRepository.buildBackupSummaryJson(data.shop.id);
      await Share.share({ message: json });
      showToast('ব্যাকআপ সারাংশ প্রস্তুত করা হয়েছে', 'success');
    } catch {
      showToast('ব্যাকআপ শেয়ার করা যায়নি', 'error');
    }
  };

  const handleConfirmReset = async () => {
    setResetConfirmOpen(false);
    try {
      await resetDbMutation.mutateAsync();
      showToast('ডেমো তথ্য নতুনের মতো রিসেট করা হয়েছে', 'success');
    } catch {
      showToast('ডেমো ডেটা রিসেট করা যায়নি', 'error');
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title="দোকানের তথ্য ও সেটিংস"
          subtitle="প্রোফাইল, বিলিং নিয়ম, থিম, নোটিফিকেশন ও ব্যাকআপ"
        />
      }
    >
      {overviewQuery.isLoading ? (
        <LoadingState label="দোকানের সেটিংস লোড হচ্ছে..." />
      ) : overviewQuery.isError || !data ? (
        <ErrorState
          title="সেটিংস পাওয়া যায়নি"
          description="আবার চেষ্টা করুন।"
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          {!canManage ? (
            <AppCard padding="sm" style={{ borderColor: colors.warning }}>
              <View style={[styles.rowStart, { gap: spacing.sm }]}>
                <ShieldAlert size={16} strokeWidth={1.5} color={colors.warning} />
                <AppText variant="caption" color="secondary" style={{ flex: 1 }}>
                  আপনার রোল ({activeUser ? USER_ROLE_LABELS[activeUser.role] : 'সদস্য'})
                  দিয়ে শুধুমাত্র থিম ও ব্যক্তিগত প্রদর্শন সেটিংস বদলানো যাবে।
                </AppText>
              </View>
            </AppCard>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="দোকানের প্রোফাইল ও সেটআপ" />
            <AppCard padding="md">
              <View style={{ gap: spacing.sm }}>
                <View style={styles.shopHeader}>
                  <View
                    style={[
                      styles.shopIconBox,
                      {
                        backgroundColor: colors.accentMuted,
                        borderColor: colors.border,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Store size={20} strokeWidth={1.5} color={colors.accentText} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="semibold">
                      {data.shop.name}
                    </AppText>
                    <AppText variant="caption" color="secondary">
                      {data.shop.businessType} · {data.shop.address}
                    </AppText>
                    <AppText variant="caption" color="muted" tabular>
                      মোবাইল: {toBengaliDigits(data.shop.phone)}
                    </AppText>
                  </View>
                </View>

                {data.allShops.length > 1 ? (
                  <AppSelect<string>
                    label="সক্রিয় দোকান পরিবর্তন"
                    value={currentShopId ?? data.shop.id}
                    options={data.allShops.map((s) => ({
                      value: s.id,
                      label: s.name,
                    }))}
                    onChange={(nextShopId) => {
                      setShop(nextShopId);
                      void queryClient.invalidateQueries();
                      showToast('দোকান পরিবর্তন করা হয়েছে', 'success');
                    }}
                  />
                ) : null}

                <View style={[styles.rowBtns, { gap: spacing.sm }]}>
                  <AppButton
                    label="তথ্য সম্পাদনা"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <Edit3 size={15} strokeWidth={1.5} color={colors.textPrimary} />
                    }
                    onPress={() => {
                      if (!canManage) {
                        showToast('সম্পাদনার অনুমতি নেই', 'warning');
                        return;
                      }
                      setShopSheetMode('edit');
                    }}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    label="নতুন দোকান"
                    size="sm"
                    leftIcon={
                      <Plus
                        size={15}
                        strokeWidth={1.5}
                        color={colors.primaryActionText}
                      />
                    }
                    onPress={() => {
                      if (!canManage) {
                        showToast('নতুন দোকান খোলার অনুমতি নেই', 'warning');
                        return;
                      }
                      setShopSheetMode('create');
                    }}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="ব্যবসা ও বিলিং নিয়ম"
              rightSlot={
                <AppText variant="caption" color="muted">
                  বিক্রি ও স্টক
                </AppText>
              }
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSwitch
                  label="ঋণাত্মক (নেগেটিভ) স্টকে বিক্রি অনুমোদন"
                  description="স্টক ০ থাকলেও জরুরি বিক্রি সম্পন্ন করা যাবে"
                  value={data.config.allowNegativeStock}
                  onValueChange={(v) =>
                    void saveConfigUpdate({ allowNegativeStock: v })
                  }
                  disabled={!canManage}
                />
                <AppDivider />
                <AppSwitch
                  label="টাকায় পূর্ণসংখ্যায় বিল রাউন্ড"
                  description="পয়সা বাদ দিয়ে নিকটতম টাকায় হিসাব সমন্বয়"
                  value={data.config.roundToTaka}
                  onValueChange={(v) => void saveConfigUpdate({ roundToTaka: v })}
                  disabled={!canManage}
                />
                <AppDivider />
                <AppSwitch
                  label="বাংলা ভয়েস অ্যাসিস্ট্যান্ট সক্রিয়"
                  description="দ্রুত বাংলা কমান্ড সহায়তা চালু রাখুন"
                  value={data.config.voiceAssistantEnabled}
                  onValueChange={(v) =>
                    void saveConfigUpdate({ voiceAssistantEnabled: v })
                  }
                  disabled={!canManage}
                />
                <AppDivider />
                <View style={{ gap: spacing.xs }}>
                  <AppText variant="secondary" weight="medium">
                    ডিফল্ট প্রিন্ট রসিদের কাগজের মাপ
                  </AppText>
                  <AppSegmentedTabs
                    options={RECEIPT_WIDTH_TABS}
                    selectedId={String(data.config.receiptWidthMm) as '58' | '80'}
                    onSelect={(val) =>
                      void saveConfigUpdate({
                        receiptWidthMm: val === '80' ? 80 : 58,
                      })
                    }
                  />
                </View>
                <AppDivider />
                <View style={[styles.taxRow, { gap: spacing.sm }]}>
                  <View style={{ flex: 1 }}>
                    <AppInput
                      label="ডিফল্ট ভ্যাট / ট্যাক্স (%)"
                      placeholder="০"
                      value={displayedTax}
                      onChangeText={setTaxDraft}
                      numericMode={{ allowDecimal: true }}
                    />
                  </View>
                  <AppButton
                    label="সংরক্ষণ"
                    size="sm"
                    loading={updateConfigMutation.isPending}
                    onPress={() => void handleSaveTax()}
                  />
                </View>
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="ভাষা, মুদ্রা ও থিম" />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <View style={styles.currencyRow}>
                  <View style={[styles.rowStart, { gap: spacing.xs }]}>
                    <Globe size={16} strokeWidth={1.5} color={colors.textSecondary} />
                    <AppText variant="secondary" weight="medium">
                      ডিফল্ট মুদ্রা
                    </AppText>
                  </View>
                  <AppBadge label="৳ টাকা (BDT)" tone="accent" />
                </View>

                <View style={{ gap: spacing.xs }}>
                  <AppText variant="secondary" weight="medium">
                    ইন্টারফেস ভাষা
                  </AppText>
                  <AppSegmentedTabs<AppLocale>
                    options={LOCALE_TABS}
                    selectedId={locale}
                    onSelect={(nextLocale) => {
                      setLocale(nextLocale);
                      showToast(
                        nextLocale === 'bn'
                          ? 'বাংলা ইন্টারফেস সক্রিয়'
                          : 'ইংরেজি প্রিফারেন্স সংরক্ষিত (মূল ইন্টারফেস বাংলা-প্রথম)',
                        'info'
                      );
                    }}
                  />
                </View>

                <AppSelect<ThemeMode>
                  label="রঙ ও ডার্ক/লাইট থিম"
                  value={mode}
                  options={THEME_OPTIONS}
                  onChange={(nextMode) => {
                    setThemeMode(nextMode);
                    showToast('থিম পরিবর্তন করা হয়েছে', 'success');
                  }}
                />
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader title="নোটিফিকেশন নিয়ন্ত্রণ" />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSwitch
                  label="কম স্টক ও স্টক শেষ সতর্কতা"
                  description="পণ্য ন্যূনতম স্টকের নিচে নামলে সতর্কতা"
                  value={prefs.lowStockEnabled}
                  onValueChange={(v) => setPref('lowStockEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label="মেয়াদ উত্তীর্ণ হওয়ার সতর্কতা"
                  description="আগামী ৩০ দিনের মধ্যে মেয়াদ শেষ হতে যাওয়া ব্যাচ"
                  value={prefs.expiryEnabled}
                  onValueChange={(v) => setPref('expiryEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label="কাস্টমার বাকি তাগাদা রিমাইন্ডার"
                  description="বকেয়া পাওনা কাস্টমারের তালিকা"
                  value={prefs.dueReminderEnabled}
                  onValueChange={(v) => setPref('dueReminderEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label="পেমেন্ট ও দৈনিক কার্যক্রমের বার্তা"
                  description="নতুন পেমেন্ট জমা ও খরচের আপডেট"
                  value={prefs.paymentAlertEnabled}
                  onValueChange={(v) => setPref('paymentAlertEnabled', v)}
                />
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="ব্যাকআপ ও অ্যাকাউন্ট নিরাপত্তা"
              rightSlot={
                <AppText variant="caption" color="muted">
                  ডেমো সংরক্ষণ
                </AppText>
              }
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <View
                  style={[
                    styles.statsBox,
                    {
                      backgroundColor: colors.surfaceRaised,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                      padding: spacing.sm,
                    },
                  ]}
                >
                  <AppText variant="caption" color="secondary" tabular>
                    পণ্য: {toBengaliDigits(data.stats.productsCount)} · বিক্রি:{' '}
                    {toBengaliDigits(data.stats.salesCount)} · ক্রয়:{' '}
                    {toBengaliDigits(data.stats.purchasesCount)} · কাস্টমার:{' '}
                    {toBengaliDigits(data.stats.customersCount)}
                  </AppText>
                </View>

                <View style={[styles.rowBtns, { gap: spacing.sm }]}>
                  <AppButton
                    label="ব্যাকআপ শেয়ার"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <Share2
                        size={15}
                        strokeWidth={1.5}
                        color={colors.textPrimary}
                      />
                    }
                    onPress={() => void handleExportBackup()}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    label="রিস্টোর (ডেমো)"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <Upload
                        size={15}
                        strokeWidth={1.5}
                        color={colors.textPrimary}
                      />
                    }
                    onPress={() =>
                      showToast(
                        'ফ্রন্টএন্ড ডেমো মোডে স্থানীয় SQLite ব্যাকআপ প্রস্তুত রয়েছে',
                        'info'
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>

                {activeUser ? (
                  <AppButton
                    label="পাসওয়ার্ড ও ৪ সংখ্যার পিন পরিবর্তন"
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <KeyRound
                        size={15}
                        strokeWidth={1.5}
                        color={colors.textPrimary}
                      />
                    }
                    onPress={() => setPasswordSheetOpen(true)}
                    fullWidth
                  />
                ) : null}

                <AppButton
                  label="ডেমো ডেটা রিসেট করুন"
                  variant="danger"
                  size="sm"
                  loading={resetDbMutation.isPending}
                  leftIcon={
                    <RefreshCw
                      size={15}
                      strokeWidth={1.5}
                      color={colors.primaryActionText}
                    />
                  }
                  onPress={() => setResetConfirmOpen(true)}
                  fullWidth
                />

                <View style={[styles.rowStart, { gap: spacing.xs }]}>
                  <DatabaseBackup
                    size={14}
                    strokeWidth={1.5}
                    color={colors.textMuted}
                  />
                  <AppText variant="caption" color="muted" style={{ flex: 1 }}>
                    ক্লাউড সিঙ্ক ও রিয়েল সার্ভার অথেনটিকেশন ব্যাকএন্ড ধাপে যুক্ত হবে।
                  </AppText>
                </View>
              </View>
            </AppCard>
          </View>
        </View>
      )}

      <ShopSetupSheet
        visible={shopSheetMode !== null}
        mode={shopSheetMode ?? 'edit'}
        shop={data?.shop ?? null}
        onClose={() => setShopSheetMode(null)}
      />

      {activeUser ? (
        <ChangePasswordSheet
          visible={passwordSheetOpen}
          userId={activeUser.id}
          onClose={() => setPasswordSheetOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        visible={resetConfirmOpen}
        title="সব ডেমো ডেটা রিসেট করবেন?"
        description="আপনার যুক্ত করা পরীক্ষামূলক এন্ট্রি মুছে গিয়ে প্রাথমিক বাংলাদেশি ডেমো তথ্য ফিরে আসবে।"
        confirmLabel="হ্যাঁ, রিসেট করুন"
        cancelLabel="বাতিল"
        destructive
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => void handleConfirmReset()}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  shopIconBox: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBtns: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taxRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsBox: {
    borderWidth: 1,
  },
});
