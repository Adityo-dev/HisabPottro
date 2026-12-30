import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  ReceiptText,
  ShoppingBag,
  Users,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBarChart,
  AppCard,
  AppDivider,
  AppScreen,
  AppSectionHeader,
  AppText,
  ArcGauge,
  CurrencyText,
  EmptyState,
  ErrorState,
  ListItem,
  LoadingState,
} from '@/components';
import { useActiveSessionQuery } from '@/features/auth/hooks/useAuth';
import { ROUTES } from '@/lib/constants/routes';
import { useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatPercent, formatQuantity } from '@/lib/utils/number';

import { AlertsSheet } from '../components/AlertsSheet';
import { CashBreakdownSheet } from '../components/CashBreakdownSheet';
import { DashboardHero } from '../components/DashboardHero';
import { DashboardKpiGrid } from '../components/DashboardKpiGrid';
import { TransactionDetailSheet } from '../components/TransactionDetailSheet';
import { useDashboardQuery } from '../hooks/useDashboard';
import type { RecentTransactionItem } from '../types/dashboard.types';

export function DashboardScreen() {
  const router = useRouter();
  const { colors, radius, resolvedScheme, spacing } = useAppTheme();
  const setThemeMode = useThemeStore((state) => state.setMode);
  const datePreset = useUiStore((state) => state.dashboardDatePreset);
  const setDatePreset = useUiStore((state) => state.setDashboardDatePreset);
  const showToast = useUiStore((state) => state.showToast);

  const sessionQuery = useActiveSessionQuery();
  const dashboardQuery = useDashboardQuery(datePreset);

  const [cashSheetOpen, setCashSheetOpen] = useState(false);
  const [alertsSheetOpen, setAlertsSheetOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<RecentTransactionItem | null>(
    null
  );

  const contextLabel = sessionQuery.data
    ? `${sessionQuery.data.shop.name} · ${sessionQuery.data.user.fullName}`
    : 'দোকান ও ব্যবসা খাতা';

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
      icon: (
        <ReceiptText size={20} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.tabs.sales),
    },
    {
      id: 'purchase',
      label: 'ক্রয় হিসাব',
      icon: (
        <ShoppingBag size={20} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.purchases.index),
    },
    {
      id: 'inventory',
      label: 'স্টক খাতা',
      icon: <Package size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.inventory.index),
    },
    {
      id: 'parties',
      label: 'বাকি-খাতা',
      icon: <Users size={20} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.parties),
    },
  ] as const;

  const summary = dashboardQuery.data;
  const collectionProgress =
    summary && summary.periodSalesPaisa > 0
      ? summary.periodCollectedPaisa / summary.periodSalesPaisa
      : 0;
  const collectionPercentLabel = formatPercent(
    Math.round(collectionProgress * 100),
    0
  );

  const alertCount =
    (summary?.lowStockCount ?? 0) + (summary?.topCustomerDues.length ?? 0);

  return (
    <AppScreen
      padded={false}
      hasTabBar
      backgroundColor={colors.heroBg}
      contentContainerStyle={styles.scrollContent}
    >
      <DashboardHero
        contextLabel={contextLabel}
        totalCashPaisa={summary?.totalCashPaisa ?? 0}
        datePreset={datePreset}
        alertCount={alertCount}
        onChangeDatePreset={setDatePreset}
        onToggleTheme={toggleTheme}
        onOpenAlerts={() => setAlertsSheetOpen(true)}
        onOpenCashBreakdown={() => setCashSheetOpen(true)}
        onNewSale={() => router.push(ROUTES.tabs.sales)}
        onCollectDue={() => router.push(ROUTES.tabs.parties)}
      />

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
                  styles.quickActionTile,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    borderRadius: radius.md,
                  },
                ]}
              >
                {action.icon}
              </View>
              <AppText
                variant="caption"
                color="secondary"
                weight="medium"
                align="center"
              >
                {action.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        {dashboardQuery.isLoading ? (
          <LoadingState label="হিসাব ও পরিসংখ্যান লোড হচ্ছে" />
        ) : dashboardQuery.isError || !summary ? (
          <ErrorState
            title="ড্যাশবোর্ড তথ্য পাওয়া যায়নি"
            onRetry={() => void dashboardQuery.refetch()}
          />
        ) : (
          <>
            <DashboardKpiGrid
              summary={summary}
              datePreset={datePreset}
              onPressSales={() => router.push(ROUTES.tabs.sales)}
              onPressProducts={() => router.push(ROUTES.tabs.products)}
              onPressParties={() => router.push(ROUTES.tabs.parties)}
              onPressMore={() => router.push(ROUTES.tabs.more)}
            />

            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSectionHeader
                  title="গত ৭ দিনের বিক্রি ও খরচ"
                  actionLabel="বিস্তারিত"
                  onActionPress={() => router.push(ROUTES.tabs.more)}
                />
                <AppBarChart
                  data={summary.chartPoints.map((pt) => ({
                    label: pt.label,
                    primaryValue: pt.salesPaisa,
                    secondaryValue: pt.expensePaisa,
                  }))}
                  primaryLabel="বিক্রি"
                  secondaryLabel="খরচ"
                />
              </View>
            </AppCard>

            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSectionHeader title="নগদ আদায় ও বাকি অনুপাত" />
                <ArcGauge
                  progress={collectionProgress}
                  centerValue={collectionPercentLabel}
                  centerLabel="নগদ আদায়"
                  leftValue={toBengaliDigits(summary.periodSalesCount)}
                  leftLabel="চালান"
                  rightValue={
                    summary.periodDueSalesPaisa > 0
                      ? `${toBengaliDigits(Math.round(summary.periodDueSalesPaisa / 100))} ৳`
                      : '০ ৳'
                  }
                  rightLabel="নতুন বাকি"
                />
              </View>
            </AppCard>

            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title="কম স্টক সতর্কতা"
                actionLabel="সব পণ্য"
                onActionPress={() => router.push(ROUTES.tabs.products)}
              />
              {summary.lowStockProducts.length === 0 ? (
                <AppCard padding="md">
                  <EmptyState
                    title="সব পণ্যের স্টক পর্যাপ্ত"
                    description="এই মুহূর্তে কোনো পণ্যের স্টক নির্ধারিত সীমার নিচে নেই।"
                  />
                </AppCard>
              ) : (
                <AppCard padding="none">
                  {summary.lowStockProducts.map((item, idx) => {
                    const isOut = item.currentStock <= 0;
                    return (
                      <React.Fragment key={item.id}>
                        <ListItem
                          title={item.name}
                          subtitle={`ন্যূনতম: ${formatQuantity(item.minStock, item.baseUnit)}`}
                          leftIcon={
                            <AlertTriangle
                              size={18}
                              strokeWidth={1.5}
                              color={isOut ? colors.negative : colors.warning}
                            />
                          }
                          rightContent={
                            <AppBadge
                              label={
                                isOut
                                  ? 'স্টক শেষ'
                                  : formatQuantity(
                                      item.currentStock,
                                      item.baseUnit
                                    )
                              }
                              tone={isOut ? 'negative' : 'warning'}
                            />
                          }
                          onPress={() => router.push(ROUTES.tabs.products)}
                        />
                        {idx < summary.lowStockProducts.length - 1 ? (
                          <AppDivider />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                </AppCard>
              )}
            </View>

            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title="সাম্প্রতিক লেনদেন"
                actionLabel="বিক্রি দেখুন"
                onActionPress={() => router.push(ROUTES.tabs.sales)}
              />
              <AppCard padding="none">
                {summary.recentTransactions.map((tx, idx) => (
                  <React.Fragment key={tx.id}>
                    <ListItem
                      title={tx.title}
                      subtitle={tx.subtitle}
                      leftIcon={
                        tx.kind === 'purchase' ? (
                          <ShoppingBag
                            size={18}
                            strokeWidth={1.5}
                            color={colors.textSecondary}
                          />
                        ) : tx.isInflow ? (
                          <ArrowDownLeft
                            size={18}
                            strokeWidth={1.5}
                            color={colors.positive}
                          />
                        ) : (
                          <ArrowUpRight
                            size={18}
                            strokeWidth={1.5}
                            color={colors.negative}
                          />
                        )
                      }
                      rightContent={
                        <CurrencyText
                          paisa={tx.amountPaisa}
                          weight="semibold"
                          color={tx.isInflow ? 'positive' : 'primary'}
                        />
                      }
                      showChevron
                      onPress={() => setSelectedTx(tx)}
                    />
                    {idx < summary.recentTransactions.length - 1 ? (
                      <AppDivider />
                    ) : null}
                  </React.Fragment>
                ))}
              </AppCard>
            </View>

            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title="সাম্প্রতিক স্টক ও কার্যক্রম" />
              <AppCard padding="none">
                {summary.recentActivity.map((act, idx) => (
                  <React.Fragment key={act.id}>
                    <ListItem
                      title={act.title}
                      subtitle={act.detail}
                      rightContent={
                        <AppBadge
                          label={act.tone === 'positive' ? 'জমা' : 'বের'}
                          tone={act.tone === 'positive' ? 'positive' : 'neutral'}
                        />
                      }
                    />
                    {idx < summary.recentActivity.length - 1 ? (
                      <AppDivider />
                    ) : null}
                  </React.Fragment>
                ))}
              </AppCard>
            </View>
          </>
        )}
      </View>

      <CashBreakdownSheet
        visible={cashSheetOpen}
        totalCashPaisa={summary?.totalCashPaisa ?? 0}
        accounts={summary?.cashAccounts ?? []}
        onClose={() => setCashSheetOpen(false)}
      />

      <AlertsSheet
        visible={alertsSheetOpen}
        lowStockProducts={summary?.lowStockProducts ?? []}
        topCustomerDues={summary?.topCustomerDues ?? []}
        onClose={() => setAlertsSheetOpen(false)}
      />

      <TransactionDetailSheet
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 0,
    gap: 0,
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
  quickActionTile: {
    width: 48,
    height: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
