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
        <ReceiptText size={18} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.tabs.sales),
    },
    {
      id: 'purchase',
      label: 'ক্রয় হিসাব',
      icon: (
        <ShoppingBag size={18} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.purchases.index),
    },
    {
      id: 'inventory',
      label: 'স্টক খাতা',
      icon: <Package size={18} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.inventory.index),
    },
    {
      id: 'parties',
      label: 'বাকি-খাতা',
      icon: <Users size={18} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.tabs.parties),
    },
  ] as const;

  const summary = dashboardQuery.data;
  const collectionProgress =
    summary && summary.periodSalesPaisa > 0
      ? Math.max(
          0,
          Math.min(1, summary.periodCollectedPaisa / summary.periodSalesPaisa)
        )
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
        periodNetProfitPaisa={summary?.periodNetProfitPaisa ?? 0}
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
          styles.bodyArea,
          {
            backgroundColor: colors.background,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.lg,
            gap: spacing.lg,
          },
        ]}
      >
        <AppCard padding="none">
          <View style={styles.commandBar}>
            {quickActions.map((action, index) => (
              <Pressable
                key={action.id}
                accessibilityRole="button"
                onPress={action.onPress}
                style={({ pressed }) => [
                  styles.commandCell,
                  {
                    borderRightColor: colors.border,
                    borderRightWidth:
                      index < quickActions.length - 1
                        ? StyleSheet.hairlineWidth
                        : 0,
                    paddingVertical: spacing.md,
                    paddingHorizontal: spacing.xs,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.commandIconBox,
                    {
                      backgroundColor: colors.surfaceRaised,
                      borderRadius: radius.sm,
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
                  numberOfLines={1}
                >
                  {action.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </AppCard>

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
              onPressPurchases={() => router.push(ROUTES.purchases.index)}
              onPressExpenses={() => router.push(ROUTES.expenses.index)}
              onPressReports={() => router.push(ROUTES.reports.index)}
              onPressProducts={() => router.push(ROUTES.inventory.index)}
              onPressParties={() => router.push(ROUTES.tabs.parties)}
              onPressMore={() => router.push(ROUTES.tabs.more)}
            />

            <AppCard padding="md">
              <View style={{ gap: spacing.md }}>
                <AppSectionHeader
                  title="গত ৭ দিনের বিক্রি ও খরচ"
                  actionLabel="বিস্তারিত"
                  onActionPress={() => router.push(ROUTES.reports.index)}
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
                <View style={styles.collectionTop}>
                  <View style={{ gap: 2 }}>
                    <AppText
                      variant="secondary"
                      color="secondary"
                      weight="semibold"
                    >
                      নগদ আদায় ও বাকি অনুপাত
                    </AppText>
                    <AppText variant="caption" color="muted">
                      নগদ আদায়ের হার ও বকেয়া তুলনা
                    </AppText>
                  </View>
                  <AppText
                    variant="figure"
                    weight="semibold"
                    color="positive"
                    tabular
                  >
                    {collectionPercentLabel}
                  </AppText>
                </View>

                <View
                  style={[
                    styles.progressTrack,
                    {
                      backgroundColor: colors.surfaceRaised,
                      borderRadius: radius.xs,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round(collectionProgress * 100)}%`,
                        backgroundColor: colors.accent,
                        borderRadius: radius.xs,
                      },
                    ]}
                  />
                </View>

                <View style={styles.collectionFooter}>
                  <View style={styles.collectionStat}>
                    <AppText variant="caption" color="muted">
                      চালান
                    </AppText>
                    <AppText variant="subhead" weight="semibold" tabular>
                      {toBengaliDigits(summary.periodSalesCount)}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.collectionStat,
                      { alignItems: 'flex-end' },
                    ]}
                  >
                    <AppText variant="caption" color="muted">
                      নতুন বাকি
                    </AppText>
                    <CurrencyText
                      paisa={summary.periodDueSalesPaisa}
                      variant="subhead"
                      weight="semibold"
                      color={
                        summary.periodDueSalesPaisa > 0 ? 'warning' : 'primary'
                      }
                    />
                  </View>
                </View>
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
                              size={17}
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
                          onPress={() => router.push(ROUTES.inventory.index)}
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
                            size={17}
                            strokeWidth={1.5}
                            color={colors.textSecondary}
                          />
                        ) : tx.isInflow ? (
                          <ArrowDownLeft
                            size={17}
                            strokeWidth={1.5}
                            color={colors.positive}
                          />
                        ) : (
                          <ArrowUpRight
                            size={17}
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
        onOpenAllNotifications={() => {
          setAlertsSheetOpen(false);
          router.push(ROUTES.notifications.index);
        }}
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
  bodyArea: {
    flex: 1,
  },
  commandBar: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  commandCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  commandIconBox: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  progressTrack: {
    height: 8,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  collectionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  collectionStat: {
    gap: 2,
  },
});
