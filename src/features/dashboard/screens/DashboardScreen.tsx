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
import { getWeekdayShortBn } from '@/lib/utils/date';
import { getUserRoleLabel } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import { useThemeStore } from '@/lib/stores/theme.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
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
  const { locale, bi, digits, t } = useTranslation();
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

  const headerTitle = sessionQuery.data
    ? sessionQuery.data.shop.name
    : t('common.appName');

  const headerSubtitle = sessionQuery.data
    ? `${sessionQuery.data.user.fullName} · ${getUserRoleLabel(sessionQuery.data.user.role, locale)}`
    : t('common.tagline');

  const toggleTheme = () => {
    const nextMode = resolvedScheme === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
    showToast(
      nextMode === 'dark'
        ? bi('ডার্ক থিম চালু হয়েছে', 'Dark theme enabled')
        : bi('লাইট থিম চালু হয়েছে', 'Light theme enabled'),
      'info'
    );
  };

  const quickActions = [
    {
      id: 'sale',
      label: bi('বিক্রি', 'Sale'),
      icon: (
        <ReceiptText size={18} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.tabs.sales),
    },
    {
      id: 'purchase',
      label: bi('ক্রয় হিসাব', 'Purchases'),
      icon: (
        <ShoppingBag size={18} strokeWidth={1.6} color={colors.accentText} />
      ),
      onPress: () => router.push(ROUTES.purchases.index),
    },
    {
      id: 'inventory',
      label: bi('স্টক খাতা', 'Inventory'),
      icon: <Package size={18} strokeWidth={1.6} color={colors.accentText} />,
      onPress: () => router.push(ROUTES.inventory.index),
    },
    {
      id: 'parties',
      label: bi('বাকি-খাতা', 'Credit Book'),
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
        title={headerTitle}
        subtitle={headerSubtitle}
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
          <LoadingState label={bi('হিসাব ও পরিসংখ্যান লোড হচ্ছে', 'Loading dashboard stats...')} />
        ) : dashboardQuery.isError || !summary ? (
          <ErrorState
            title={bi('ড্যাশবোর্ড তথ্য পাওয়া যায়নি', 'Dashboard data unavailable')}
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
                  title={bi('গত ৭ দিনের বিক্রি ও খরচ', 'Last 7 Days Sales & Expense')}
                  actionLabel={bi('বিস্তারিত', 'Details')}
                  onActionPress={() => router.push(ROUTES.reports.index)}
                />
                <AppBarChart
                  data={summary.chartPoints.map((pt) => ({
                    label: pt.dateKey ? getWeekdayShortBn(pt.dateKey, locale) : pt.label,
                    primaryValue: pt.salesPaisa,
                    secondaryValue: pt.expensePaisa,
                  }))}
                  primaryLabel={bi('বিক্রি', 'Sales')}
                  secondaryLabel={bi('খরচ', 'Expense')}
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
                      {bi('নগদ আদায় ও বাকি অনুপাত', 'Cash Collection vs Due')}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {bi('নগদ আদায়ের হার ও বকেয়া তুলনা', 'Collection rate vs pending dues')}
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
                      {bi('চালান', 'Invoices')}
                    </AppText>
                    <AppText variant="subhead" weight="semibold" tabular>
                      {digits(summary.periodSalesCount)}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.collectionStat,
                      { alignItems: 'flex-end' },
                    ]}
                  >
                    <AppText variant="caption" color="muted">
                      {bi('নতুন বাকি', 'New Due')}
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
                title={bi('কম স্টক সতর্কতা', 'Low Stock Alerts')}
                actionLabel={bi('সব পণ্য', 'All Products')}
                onActionPress={() => router.push(ROUTES.tabs.products)}
              />
              {summary.lowStockProducts.length === 0 ? (
                <AppCard padding="md">
                  <EmptyState
                    title={bi('সব পণ্যের স্টক পর্যাপ্ত', 'All products in stock')}
                    description={bi(
                      'এই মুহূর্তে কোনো পণ্যের স্টক নির্ধারিত সীমার নিচে নেই।',
                      'No products are currently below minimum stock levels.'
                    )}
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
                          subtitle={bi(
                            `ন্যূনতম: ${formatQuantity(item.minStock, item.baseUnit)}`,
                            `Min stock: ${formatQuantity(item.minStock, item.baseUnit)}`
                          )}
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
                                  ? bi('স্টক শেষ', 'Out of stock')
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
                title={bi('সাম্প্রতিক লেনদেন', 'Recent Transactions')}
                actionLabel={bi('বিক্রি দেখুন', 'View Sales')}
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
              <AppSectionHeader
                title={bi('সাম্প্রতিক স্টক ও কার্যক্রম', 'Recent Stock & Activity')}
              />
              <AppCard padding="none">
                {summary.recentActivity.map((act, idx) => (
                  <React.Fragment key={act.id}>
                    <ListItem
                      title={act.title}
                      subtitle={act.detail}
                      rightContent={
                        <AppBadge
                          label={
                            act.tone === 'positive'
                              ? bi('জমা', 'In')
                              : bi('বের', 'Out')
                          }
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
