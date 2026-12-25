import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Bell,
  Database,
  Eye,
  EyeOff,
  Moon,
  Package,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Sun,
  Users,
  Wallet,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppScreen,
  AppSectionHeader,
  AppStatCard,
  AppText,
  ArcGauge,
  CurrencyText,
  HisabPottroMark,
  LoadingState,
} from '@/components';
import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import { APP_CONFIG, USER_ROLE_LABELS } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { getDatabase } from '@/lib/db/sqlite';
import { useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore, type DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

const DATE_SCOPES: readonly { id: DashboardDatePreset; label: string }[] = [
  { id: 'today', label: 'আজ' },
  { id: 'week', label: 'সপ্তাহ' },
  { id: 'month', label: 'মাস' },
  { id: 'year', label: 'বছর' },
];

export function DashboardShellScreen() {
  const router = useRouter();
  const { colors, radius, resolvedScheme, spacing } = useAppTheme();
  const setThemeMode = useThemeStore((state) => state.setMode);
  const datePreset = useUiStore((state) => state.dashboardDatePreset);
  const setDatePreset = useUiStore((state) => state.setDashboardDatePreset);
  const showToast = useUiStore((state) => state.showToast);

  const [hideBalance, setHideBalance] = useState(false);
  const sessionQuery = useActiveSessionQuery();
  const activeShopName = sessionQuery.data?.shop.name ?? APP_CONFIG.appNameBn;
  const activeUserLabel = sessionQuery.data
    ? `${sessionQuery.data.user.fullName} · ${USER_ROLE_LABELS[sessionQuery.data.user.role]}`
    : 'দোকান ব্যবস্থাপনা · ফাউন্ডেশন';

  const dbStatusQuery = useQuery({
    queryKey: ['foundation', 'db-status'],
    queryFn: async () => {
      const db = await getDatabase();
      const row = await db.getFirstAsync<{ version: number; name: string }>(
        'SELECT version, name FROM _migrations ORDER BY version DESC LIMIT 1'
      );
      return row ?? { version: 0, name: 'uninitialized' };
    },
  });

  const toggleTheme = () => {
    const nextMode = resolvedScheme === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
    showToast(
      nextMode === 'dark' ? 'ডার্ক থিম চালু হয়েছে' : 'লাইট থিম চালু হয়েছে',
      'info'
    );
  };

  const quickActions = [
    {
      id: 'sale',
      label: 'বিক্রি',
      icon: <ReceiptText size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.sales),
    },
    {
      id: 'products',
      label: 'পণ্য',
      icon: <Package size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.products),
    },
    {
      id: 'parties',
      label: 'বাকি-খাতা',
      icon: <Users size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.parties),
    },
    {
      id: 'more',
      label: 'আরও',
      icon: <SlidersHorizontal size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.more),
    },
  ] as const;

  return (
    <AppScreen
      padded={false}
      hasTabBar
      backgroundColor={colors.heroBg}
      contentContainerStyle={styles.scrollContent}
    >
      <View
        style={[
          styles.heroSection,
          {
            backgroundColor: colors.heroBg,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxl,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={[styles.brandCluster, { gap: spacing.sm }]}>
            <View
              style={[
                styles.shopAvatar,
                {
                  backgroundColor: colors.heroSurface,
                  borderColor: colors.heroBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <HisabPottroMark size={36} variant="forest" />
            </View>
            <View>
              <AppText
                variant="subhead"
                weight="semibold"
                style={{ color: colors.heroText }}
              >
                {activeShopName}
              </AppText>
              <AppText variant="caption" style={{ color: colors.heroTextMuted }}>
                {activeUserLabel}
              </AppText>
            </View>
          </View>

          <View style={[styles.topActions, { gap: spacing.sm }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="থিম পরিবর্তন করুন"
              onPress={toggleTheme}
              style={[
                styles.heroIconBtn,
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="নোটিফিকেশন"
              onPress={() =>
                showToast('নোটিফিকেশন মডিউল Phase 7-এ যুক্ত হবে', 'info')
              }
              style={[
                styles.heroIconBtn,
                {
                  backgroundColor: colors.heroSurface,
                  borderColor: colors.heroBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Bell size={18} strokeWidth={1.6} color={colors.heroText} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.balanceBlock, { gap: spacing.xs }]}>
          <AppText variant="secondary" style={{ color: colors.heroTextMuted }}>
            আজকের ক্যাশ স্থিতি
          </AppText>
          <View style={[styles.balanceRow, { gap: spacing.sm }]}>
            {hideBalance ? (
              <AppText
                variant="heroFigure"
                tabular
                style={{ color: colors.heroText }}
              >
                ৳ ••••••
              </AppText>
            ) : (
              <CurrencyText
                paisa={0}
                variant="heroFigure"
                style={{ color: colors.heroText }}
              />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                hideBalance ? 'টাকা দেখান' : 'টাকা লুকান'
              }
              onPress={() => setHideBalance((prev) => !prev)}
              hitSlop={8}
            >
              {hideBalance ? (
                <EyeOff size={18} strokeWidth={1.6} color={colors.heroTextMuted} />
              ) : (
                <Eye size={18} strokeWidth={1.6} color={colors.heroTextMuted} />
              )}
            </Pressable>
          </View>
        </View>

        <View style={[styles.ctaRow, { gap: spacing.sm }]}>
          <View style={styles.ctaItem}>
            <AppButton
              label="নতুন বিক্রি"
              variant="accent"
              size="md"
              fullWidth
              leftIcon={
                <Plus size={16} strokeWidth={2} color={colors.heroAccentText} />
              }
              onPress={() => router.push(ROUTES.tabs.sales)}
            />
          </View>
          <View style={styles.ctaItem}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(ROUTES.tabs.parties)}
              style={({ pressed }) => [
                styles.heroSecondaryBtn,
                {
                  backgroundColor: colors.heroSurface,
                  borderColor: colors.heroBorder,
                  borderRadius: radius.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Wallet size={16} strokeWidth={1.6} color={colors.heroText} />
              <AppText
                variant="body"
                weight="medium"
                style={{ color: colors.heroText }}
              >
                বাকি আদায়
              </AppText>
            </Pressable>
          </View>
        </View>

        <View
          style={[
            styles.scopeTray,
            {
              backgroundColor: colors.heroSurface,
              borderColor: colors.heroBorder,
              borderRadius: radius.md,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <AppText variant="caption" style={{ color: colors.heroTextMuted }}>
            হিসাবের সময়কাল
          </AppText>
          <View style={[styles.scopeRow, { gap: spacing.sm }]}>
            {DATE_SCOPES.map((scope) => {
              const active = scope.id === datePreset;
              return (
                <Pressable
                  key={scope.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setDatePreset(scope.id)}
                  style={[
                    styles.scopePill,
                    {
                      borderRadius: radius.sm,
                      backgroundColor: active
                        ? colors.heroAccent
                        : 'transparent',
                      borderColor: active
                        ? colors.heroAccent
                        : colors.heroBorder,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight="medium"
                    style={{
                      color: active
                        ? colors.heroAccentText
                        : colors.heroTextMuted,
                    }}
                  >
                    {scope.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View
        style={[
          styles.bodySheet,
          {
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.md,
            borderTopRightRadius: radius.md,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xl,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={styles.quickActionGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.id}
              accessibilityRole="button"
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.quickActionItem,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View
                style={[
                  styles.quickActionCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                {action.icon}
              </View>
              <AppText variant="caption" color="secondary" weight="medium">
                {action.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        <View style={[styles.kpiGrid, { gap: spacing.md }]}>
          <AppStatCard
            label="মোট বিক্রি"
            amountPaisa={0}
            comparisonText="Phase 4-এ লাইভ হবে"
            style={styles.kpiItem}
          />
          <AppStatCard
            label="মোট খরচ"
            amountPaisa={0}
            comparisonText="Phase 4-এ লাইভ হবে"
            style={styles.kpiItem}
          />
        </View>

        <AppCard padding="md">
          <View style={{ gap: spacing.md }}>
            <AppSectionHeader title="আয় ও সংগ্রহ প্রিভিউ" />
            <ArcGauge
              progress={0}
              centerValue="০%"
              centerLabel="সংগ্রহ হার"
              leftValue="০"
              leftLabel="চালান"
              rightValue="০"
              rightLabel="বাকি"
            />
          </View>
        </AppCard>

        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader title="সিস্টেম স্ট্যাটাস" />
          <AppCard padding="md">
            {dbStatusQuery.isLoading ? (
              <LoadingState label="ডাটাবেস পরীক্ষা করা হচ্ছে" />
            ) : (
              <View style={{ gap: spacing.md }}>
                <View style={[styles.rowBetween, { gap: spacing.sm }]}>
                  <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                    <Database
                      size={18}
                      strokeWidth={1.6}
                      color={colors.textSecondary}
                    />
                    <AppText variant="body" weight="medium">
                      Expo SQLite লোকাল স্টোরেজ
                    </AppText>
                  </View>
                  <AppBadge label="সক্রিয়" tone="positive" />
                </View>
                <AppText variant="secondary" color="secondary">
                  স্কিমা ভার্সন: {dbStatusQuery.data?.version ?? 1} (পয়সা-ভিত্তিক পূর্ণসংখ্যা হিসাব ও লেজার প্রস্তুত)
                </AppText>
                <AppButton
                  label="টোস্ট ফিডব্যাক যাচাই করুন"
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    showToast('ফাউন্ডেশন সিস্টেম সঠিকভাবে কাজ করছে', 'success')
                  }
                />
              </View>
            )}
          </AppCard>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 0,
    gap: 0,
  },
  heroSection: {
    width: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  shopAvatar: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroIconBtn: {
    width: 40,
    height: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceBlock: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaItem: {
    flex: 1,
  },
  heroSecondaryBtn: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  scopeTray: {
    borderWidth: 1,
  },
  scopeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scopePill: {
    flex: 1,
    minHeight: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodySheet: {
    marginTop: -12,
    flex: 1,
  },
  quickActionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActionItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  quickActionCircle: {
    width: 52,
    height: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
  },
  kpiItem: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
});
