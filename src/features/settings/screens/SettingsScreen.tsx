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
import React, { useMemo, useState } from 'react';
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
import { getUserRoleLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';
import { type ThemeMode, useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseBilingualNumber } from '@/lib/utils/digits';

import { ChangePasswordSheet } from '../components/ChangePasswordSheet';
import { ShopSetupSheet } from '../components/ShopSetupSheet';
import {
  useResetDemoDatabaseMutation,
  useSettingsOverviewQuery,
  useUpdateShopConfigMutation,
  useUpdateShopLocaleMutation,
} from '../hooks/useSettings';
import { settingsRepository } from '../repository/settingsRepository';

export function SettingsScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const queryClient = useQueryClient();
  const showToast = useUiStore((s) => s.showToast);

  const mode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const currentShopId = useSessionStore((s) => s.currentShopId);
  const setShop = useSessionStore((s) => s.setShop);
  const setLocale = useSessionStore((s) => s.setLocale);
  const receiptLocale = useSessionStore((s) => s.receiptLocale);
  const setReceiptLocale = useSessionStore((s) => s.setReceiptLocale);

  const prefs = useNotificationStore((s) => s.preferences);
  const setPref = useNotificationStore((s) => s.setPreference);

  const sessionQuery = useActiveSessionQuery();
  const overviewQuery = useSettingsOverviewQuery();
  const updateConfigMutation = useUpdateShopConfigMutation();
  const updateLocaleMutation = useUpdateShopLocaleMutation();
  const resetDbMutation = useResetDemoDatabaseMutation();
  const permission = usePermission();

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

  const localeTabs = useMemo(
    () => [
      { id: 'bn' as const, label: bi('বাংলা (ডিফল্ট)', 'Bangla (বাংলা)') },
      { id: 'en' as const, label: bi('English (ইংরেজি)', 'English') },
    ],
    [bi]
  );

  const receiptLocaleTabs = useMemo(
    () => [
      { id: 'bn' as const, label: bi('বাংলা রসিদ', 'Bangla Receipt') },
      { id: 'en' as const, label: bi('English রসিদ', 'English Receipt') },
    ],
    [bi]
  );

  const receiptWidthTabs = useMemo(
    () => [
      { id: '58' as const, label: bi('৫৮ মিমি রসিদ', '58mm Receipt') },
      { id: '80' as const, label: bi('৮০ মিমি রসিদ', '80mm Receipt') },
    ],
    [bi]
  );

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
      : digits(data?.config.defaultTaxPercent ?? 0);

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
      showToast(
        bi(
          'সেটিংস পরিবর্তনের জন্য মালিক বা অ্যাডমিন অনুমতি প্রয়োজন',
          'Owner or Admin permission required to change settings'
        ),
        'warning'
      );
      return;
    }

    try {
      await updateConfigUpdate(patch, data.config);
      showToast(bi('সেটিংস সংরক্ষিত হয়েছে', 'Settings saved'), 'success');
    } catch {
      showToast(
        bi('সেটিংস সংরক্ষণ করা যায়নি', 'Could not save settings'),
        'error'
      );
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
      showToast(
        bi(
          'সঠিক ভ্যাট হার দিন (০% থেকে ৫০%)',
          'Enter a valid tax rate (0% to 50%)'
        ),
        'warning'
      );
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
      showToast(
        bi('ব্যাকআপ সারাংশ প্রস্তুত করা হয়েছে', 'Backup summary ready to share'),
        'success'
      );
    } catch {
      showToast(
        bi('ব্যাকআপ শেয়ার করা যায়নি', 'Could not share backup'),
        'error'
      );
    }
  };

  const handleConfirmReset = async () => {
    setResetConfirmOpen(false);
    try {
      await resetDbMutation.mutateAsync();
      showToast(
        bi(
          'ডেমো তথ্য নতুনের মতো রিসেট করা হয়েছে',
          'Demo data reset to defaults'
        ),
        'success'
      );
    } catch {
      showToast(
        bi('ডেমো ডেটা রিসেট করা যায়নি', 'Could not reset demo data'),
        'error'
      );
    }
  };

  const handleSelectAppLocale = (nextLocale: AppLocale) => {
    setLocale(nextLocale);
    void queryClient.invalidateQueries();
    void updateLocaleMutation.mutateAsync({ appLocale: nextLocale }).catch(() => undefined);
    showToast(
      nextLocale === 'bn'
        ? 'বাংলা ইন্টারফেস সক্রিয় হয়েছে'
        : 'English interface activated',
      'success'
    );
  };

  const handleSelectReceiptLocale = (nextReceiptLocale: AppLocale) => {
    setReceiptLocale(nextReceiptLocale);
    void updateLocaleMutation
      .mutateAsync({ receiptLocale: nextReceiptLocale })
      .catch(() => undefined);
    showToast(
      nextReceiptLocale === 'bn'
        ? bi('রসিদ ও প্রিন্টের ভাষা বাংলা করা হয়েছে', 'Receipts set to Bangla')
        : bi('রসিদ ও প্রিন্টের ভাষা ইংরেজি করা হয়েছে', 'Receipts set to English'),
      'success'
    );
  };

  return (
    <AppScreen
      header={
        <AppHeader
          showBack
          title={bi('দোকানের তথ্য ও সেটিংস', 'Shop Info & Settings')}
          subtitle={bi(
            'প্রোফাইল, বিলিং নিয়ম, থিম, নোটিফিকেশন ও ব্যাকআপ',
            'Profile, billing rules, theme, alerts & backup'
          )}
        />
      }
    >
      {overviewQuery.isLoading ? (
        <LoadingState
          label={bi('দোকানের সেটিংস লোড হচ্ছে...', 'Loading shop settings...')}
        />
      ) : overviewQuery.isError || !data ? (
        <ErrorState
          title={bi('সেটিংস পাওয়া যায়নি', 'Settings not found')}
          description={bi('আবার চেষ্টা করুন।', 'Please try again.')}
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          {!canManage ? (
            <AppCard padding="sm" style={{ borderColor: colors.warning }}>
              <View style={[styles.rowStart, { gap: spacing.sm }]}>
                <ShieldAlert size={16} strokeWidth={1.5} color={colors.warning} />
                <AppText variant="caption" color="secondary" style={{ flex: 1 }}>
                  {bi(
                    `আপনার রোল (${
                      activeUser ? getUserRoleLabel(activeUser.role, 'bn') : 'সদস্য'
                    }) দিয়ে শুধুমাত্র থিম ও ব্যক্তিগত প্রদর্শন সেটিংস বদলানো যাবে।`,
                    `Your role (${
                      activeUser
                        ? getUserRoleLabel(activeUser.role, 'en')
                        : 'Member'
                    }) can only adjust theme and display preferences.`
                  )}
                </AppText>
              </View>
            </AppCard>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('দোকানের প্রোফাইল ও সেটআপ', 'Shop Profile & Setup')}
            />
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
                      {bi('মোবাইল:', 'Mobile:')} {digits(data.shop.phone)}
                    </AppText>
                  </View>
                </View>

                {data.allShops.length > 1 ? (
                  <AppSelect<string>
                    label={bi('সক্রিয় দোকান পরিবর্তন', 'Switch Active Shop')}
                    value={currentShopId ?? data.shop.id}
                    options={data.allShops.map((s) => ({
                      value: s.id,
                      label: s.name,
                    }))}
                    onChange={(nextShopId) => {
                      setShop(nextShopId);
                      void queryClient.invalidateQueries();
                      showToast(
                        bi('দোকান পরিবর্তন করা হয়েছে', 'Active shop switched'),
                        'success'
                      );
                    }}
                  />
                ) : null}

                <View style={[styles.rowBtns, { gap: spacing.sm }]}>
                  <AppButton
                    label={bi('তথ্য সম্পাদনা', 'Edit Profile')}
                    variant="secondary"
                    size="sm"
                    leftIcon={
                      <Edit3 size={15} strokeWidth={1.5} color={colors.textPrimary} />
                    }
                    onPress={() => {
                      if (!canManage) {
                        showToast(
                          bi(
                            'সম্পাদনার অনুমতি নেই',
                            'No permission to edit shop profile'
                          ),
                          'warning'
                        );
                        return;
                      }
                      setShopSheetMode('edit');
                    }}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    label={bi('নতুন দোকান', 'New Shop')}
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
                        showToast(
                          bi(
                            'নতুন দোকান খোলার অনুমতি নেই',
                            'No permission to create a shop'
                          ),
                          'warning'
                        );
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
              title={bi('ব্যবসা ও বিলিং নিয়ম', 'Business & Billing Rules')}
              rightSlot={
                <AppText variant="caption" color="muted">
                  {bi('বিক্রি ও স্টক', 'Sales & Stock')}
                </AppText>
              }
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSwitch
                  label={bi(
                    'ঋণাত্মক (নেগেটিভ) স্টকে বিক্রি অনুমোদন',
                    'Allow Negative Stock Sales'
                  )}
                  description={bi(
                    'স্টক ০ থাকলেও জরুরি বিক্রি সম্পন্ন করা যাবে',
                    'Complete urgent sales even when stock reaches 0'
                  )}
                  value={data.config.allowNegativeStock}
                  onValueChange={(v) =>
                    void saveConfigUpdate({ allowNegativeStock: v })
                  }
                  disabled={!canManage}
                />
                <AppDivider />
                <AppSwitch
                  label={bi(
                    'টাকায় পূর্ণসংখ্যায় বিল রাউন্ড',
                    'Round Bill Total to Whole Taka'
                  )}
                  description={bi(
                    'পয়সা বাদ দিয়ে নিকটতম টাকায় হিসাব সমন্বয়',
                    'Round invoice total to nearest whole taka'
                  )}
                  value={data.config.roundToTaka}
                  onValueChange={(v) => void saveConfigUpdate({ roundToTaka: v })}
                  disabled={!canManage}
                />
                <AppDivider />
                <AppSwitch
                  label={bi(
                    'বাংলা ভয়েস অ্যাসিস্ট্যান্ট সক্রিয়',
                    'Enable Voice Assistant'
                  )}
                  description={bi(
                    'দ্রুত ভয়েস কমান্ড সহায়তা চালু রাখুন',
                    'Keep quick voice command assistant active'
                  )}
                  value={data.config.voiceAssistantEnabled}
                  onValueChange={(v) =>
                    void saveConfigUpdate({ voiceAssistantEnabled: v })
                  }
                  disabled={!canManage}
                />
                <AppDivider />
                <View style={{ gap: spacing.xs }}>
                  <AppText variant="secondary" weight="medium">
                    {bi(
                      'ডিফল্ট প্রিন্ট রসিদের কাগজের মাপ',
                      'Default Receipt Paper Width'
                    )}
                  </AppText>
                  <AppSegmentedTabs
                    options={receiptWidthTabs}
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
                      label={bi('ডিফল্ট ভ্যাট / ট্যাক্স (%)', 'Default VAT / Tax (%)')}
                      placeholder={digits('0')}
                      value={displayedTax}
                      onChangeText={setTaxDraft}
                      numericMode={{ allowDecimal: true }}
                    />
                  </View>
                  <AppButton
                    label={bi('সংরক্ষণ', 'Save')}
                    size="sm"
                    loading={updateConfigMutation.isPending}
                    onPress={() => void handleSaveTax()}
                  />
                </View>
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('ভাষা, মুদ্রা ও থিম', 'Language, Currency & Theme')}
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <View style={styles.currencyRow}>
                  <View style={[styles.rowStart, { gap: spacing.xs }]}>
                    <Globe size={16} strokeWidth={1.5} color={colors.textSecondary} />
                    <AppText variant="secondary" weight="medium">
                      {bi('ডিফল্ট মুদ্রা', 'Default Currency')}
                    </AppText>
                  </View>
                  <AppBadge label={bi('৳ টাকা (BDT)', '৳ BDT')} tone="accent" />
                </View>

                <View style={{ gap: spacing.xs }}>
                  <AppText variant="secondary" weight="medium">
                    {bi('ইন্টারফেস ভাষা', 'Interface Language')}
                  </AppText>
                  <AppSegmentedTabs<AppLocale>
                    options={localeTabs}
                    selectedId={locale}
                    onSelect={handleSelectAppLocale}
                  />
                </View>

                <View style={{ gap: spacing.xs }}>
                  <AppText variant="secondary" weight="medium">
                    {bi('রসিদ ও প্রিন্টের ভাষা', 'Receipt & Print Language')}
                  </AppText>
                  <AppSegmentedTabs<AppLocale>
                    options={receiptLocaleTabs}
                    selectedId={receiptLocale}
                    onSelect={handleSelectReceiptLocale}
                  />
                </View>

                <AppSelect<ThemeMode>
                  label={bi('রঙ ও ডার্ক/লাইট থিম', 'Color & Dark/Light Theme')}
                  value={mode}
                  options={themeOptions}
                  onChange={(nextMode) => {
                    setThemeMode(nextMode);
                    showToast(
                      bi('থিম পরিবর্তন করা হয়েছে', 'Theme updated'),
                      'success'
                    );
                  }}
                />
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('নোটিফিকেশন নিয়ন্ত্রণ', 'Notification Controls')}
            />
            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSwitch
                  label={bi(
                    'কম স্টক ও স্টক শেষ সতর্কতা',
                    'Low Stock & Out-of-Stock Alerts'
                  )}
                  description={bi(
                    'পণ্য ন্যূনতম স্টকের নিচে নামলে সতর্কতা',
                    'Alert when product drops below minimum stock'
                  )}
                  value={prefs.lowStockEnabled}
                  onValueChange={(v) => setPref('lowStockEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label={bi(
                    'মেয়াদ উত্তীর্ণ হওয়ার সতর্কতা',
                    'Expiry Alert Notifications'
                  )}
                  description={bi(
                    'আগামী ৩০ দিনের মধ্যে মেয়াদ শেষ হতে যাওয়া ব্যাচ',
                    'Batches expiring within the next 30 days'
                  )}
                  value={prefs.expiryEnabled}
                  onValueChange={(v) => setPref('expiryEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label={bi(
                    'কাস্টমার বাকি তাগাদা রিমাইন্ডার',
                    'Customer Due Reminders'
                  )}
                  description={bi(
                    'বকেয়া পাওনা কাস্টমারের তালিকা',
                    'Notifications for overdue customer receivables'
                  )}
                  value={prefs.dueReminderEnabled}
                  onValueChange={(v) => setPref('dueReminderEnabled', v)}
                />
                <AppDivider />
                <AppSwitch
                  label={bi(
                    'পেমেন্ট ও দৈনিক কার্যক্রমের বার্তা',
                    'Payment & Daily Activity Alerts'
                  )}
                  description={bi(
                    'নতুন পেমেন্ট জমা ও খরচের আপডেট',
                    'Updates for new payments and expenses'
                  )}
                  value={prefs.paymentAlertEnabled}
                  onValueChange={(v) => setPref('paymentAlertEnabled', v)}
                />
              </View>
            </AppCard>
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('ব্যাকআপ ও অ্যাকাউন্ট নিরাপত্তা', 'Backup & Account Security')}
              rightSlot={
                <AppText variant="caption" color="muted">
                  {bi('ডেমো সংরক্ষণ', 'Local Demo Storage')}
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
                    {bi(
                      `পণ্য: ${digits(data.stats.productsCount)} · বিক্রি: ${digits(
                        data.stats.salesCount
                      )} · ক্রয়: ${digits(data.stats.purchasesCount)} · কাস্টমার: ${digits(
                        data.stats.customersCount
                      )}`,
                      `Products: ${digits(data.stats.productsCount)} · Sales: ${digits(
                        data.stats.salesCount
                      )} · Purchases: ${digits(
                        data.stats.purchasesCount
                      )} · Customers: ${digits(data.stats.customersCount)}`
                    )}
                  </AppText>
                </View>

                <View style={[styles.rowBtns, { gap: spacing.sm }]}>
                  <AppButton
                    label={bi('ব্যাকআপ শেয়ার', 'Share Backup')}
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
                    label={bi('রিস্টোর (ডেমো)', 'Restore (Demo)')}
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
                        bi(
                          'ফ্রন্টএন্ড ডেমো মোডে স্থানীয় SQLite ব্যাকআপ প্রস্তুত রয়েছে',
                          'Local SQLite backup snapshot is ready in demo mode'
                        ),
                        'info'
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>

                {activeUser ? (
                  <AppButton
                    label={bi(
                      'পাসওয়ার্ড ও ৪ সংখ্যার পিন পরিবর্তন',
                      'Change Password & 4-Digit PIN'
                    )}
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
                  label={bi('ডেমো ডেটা রিসেট করুন', 'Reset Demo Data')}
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
                    {bi(
                      'ক্লাউড সিঙ্ক ও রিয়েল সার্ভার অথেনটিকেশন ব্যাকএন্ড ধাপে যুক্ত হবে।',
                      'Cloud sync and live server authentication will be added in the backend phase.'
                    )}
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
        title={bi('সব ডেমো ডেটা রিসেট করবেন?', 'Reset All Demo Data?')}
        description={bi(
          'আপনার যুক্ত করা পরীক্ষামূলক এন্ট্রি মুছে গিয়ে প্রাথমিক বাংলাদেশি ডেমো তথ্য ফিরে আসবে।',
          'Your test entries will be cleared and initial Bangladesh demo shop data will be restored.'
        )}
        confirmLabel={bi('হ্যাঁ, রিসেট করুন', 'Yes, Reset')}
        cancelLabel={t('common.cancel')}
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
