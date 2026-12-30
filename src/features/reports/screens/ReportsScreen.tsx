import { useRouter } from 'expo-router';
import { AlertTriangle, BarChart3, Building2, TrendingUp, User } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBarChart,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSectionHeader,
  AppSegmentedTabs,
  AppStatCard,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  ListItem,
  LoadingState,
} from '@/components';
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useTranslation } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatPercent, formatQuantity } from '@/lib/utils/number';

import { useReportsOverviewQuery } from '../hooks/useReports';

type ReportSection = 'pnl' | 'products' | 'purchase_expense' | 'parties_pay';

export function ReportsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();

  const periodTabs = useMemo(
    () => [
      { id: 'today' as const, label: bi('দিন', 'Day') },
      { id: 'week' as const, label: t('common.week') },
      { id: 'month' as const, label: t('common.month') },
      { id: 'year' as const, label: t('common.year') },
    ],
    [bi, t]
  );

  const reportSections = useMemo(
    () => [
      { id: 'pnl' as const, label: bi('বিক্রি ও লাভ', 'Sales & P&L') },
      { id: 'products' as const, label: bi('পণ্য ও স্টক', 'Products & Stock') },
      {
        id: 'purchase_expense' as const,
        label: bi('ক্রয় ও খরচ', 'Purchase & Exp'),
      },
      {
        id: 'parties_pay' as const,
        label: bi('বাকি ও পেমেন্ট', 'Due & Payments'),
      },
    ],
    [bi]
  );

  const [preset, setPreset] = useState<DashboardDatePreset>('month');
  const [section, setSection] = useState<ReportSection>('pnl');

  const query = useReportsOverviewQuery(preset);
  const data = query.data;

  const maxBestSellerRev = useMemo(
    () =>
      Math.max(
        1,
        ...(data?.bestSellingProducts ?? []).map((p) => p.revenuePaisa)
      ),
    [data?.bestSellingProducts]
  );

  const maxExpCat = useMemo(
    () =>
      Math.max(1, ...(data?.expenseCategories ?? []).map((e) => e.totalPaisa)),
    [data?.expenseCategories]
  );

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('রিপোর্ট ও বিশ্লেষণ', 'Reports & Analytics')}
          subtitle={bi(
            'লাভ-ক্ষতি, বিক্রি, ক্রয়, খরচ, স্টক ও বাকি রিপোর্ট',
            'P&L, sales, purchases, expenses, stock & due reports'
          )}
          showBack
        />
      }
    >
      <AppSegmentedTabs<DashboardDatePreset>
        options={periodTabs}
        selectedId={preset}
        onSelect={setPreset}
      />

      <FilterBar<ReportSection>
        options={reportSections}
        selectedId={section}
        onSelect={setSection}
      />

      {query.isLoading ? (
        <LoadingState
          label={bi('রিপোর্ট হিসাব প্রস্তুত হচ্ছে', 'Preparing reports')}
        />
      ) : query.isError || !data ? (
        <ErrorState
          title={bi('রিপোর্ট লোড করা যায়নি', 'Could not load reports')}
          onRetry={() => void query.refetch()}
        />
      ) : section === 'pnl' ? (
        <View style={{ gap: spacing.lg }}>
          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label={bi('মোট বিক্রি', 'Total Sales')}
              amountPaisa={data.salesTotalPaisa}
              comparisonText={bi(
                `${digits(data.salesCount)}টি চালান`,
                `${digits(data.salesCount)} invoices`
              )}
              style={styles.halfCol}
            />
            <AppStatCard
              label={bi('নিট লাভ', 'Net Profit')}
              amountPaisa={data.netProfitPaisa}
              valueColor={data.netProfitPaisa >= 0 ? 'positive' : 'negative'}
              comparisonText={`${bi('মার্জিন:', 'Margin:')} ${formatPercent(
                data.netMarginPercent,
                1
              )}`}
              comparisonTone={data.netProfitPaisa >= 0 ? 'positive' : 'negative'}
              style={styles.halfCol}
            />
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={bi('লাভ ও ক্ষতি বিবরণী (P&L)', 'Profit & Loss Statement')}
              />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('মোট বিক্রয় আয়', 'Total Sales Revenue')}
                </AppText>
                <CurrencyText paisa={data.salesTotalPaisa} weight="semibold" />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('পণ্য ক্রয়মূল্য (COGS)', 'Cost of Goods Sold (COGS)')}
                </AppText>
                <CurrencyText paisa={-data.cogsPaisa} color="secondary" />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" weight="medium">
                  {bi('মোট মুনাফা', 'Gross Profit')} (
                  {formatPercent(data.grossMarginPercent, 1)})
                </AppText>
                <CurrencyText
                  paisa={data.grossProfitPaisa}
                  weight="semibold"
                  color={data.grossProfitPaisa >= 0 ? 'positive' : 'negative'}
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('দোকানের পরিচালনা খরচ', 'Operating Expenses')}
                </AppText>
                <CurrencyText
                  paisa={-data.expensesTotalPaisa}
                  color="warning"
                />
              </View>
              <AppDivider />
              <View style={styles.pnlRow}>
                <AppText variant="body" weight="semibold">
                  {bi('নিট লাভ / ক্ষতি', 'Net Profit / Loss')}
                </AppText>
                <CurrencyText
                  paisa={data.netProfitPaisa}
                  variant="title"
                  weight="semibold"
                  color={data.netProfitPaisa >= 0 ? 'positive' : 'negative'}
                />
              </View>
            </View>
          </AppCard>

          <AppCard padding="md">
            <View style={{ gap: spacing.md }}>
              <AppSectionHeader
                title={bi('বিক্রি ও খরচের ধারা', 'Sales & Expense Trend')}
              />
              <AppBarChart
                data={data.chartSeries.map((pt) => ({
                  label: pt.label,
                  primaryValue: pt.salesPaisa,
                  secondaryValue: pt.expensePaisa,
                }))}
                primaryLabel={bi('বিক্রি', 'Sales')}
                secondaryLabel={bi('খরচ', 'Expense')}
              />
            </View>
          </AppCard>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={bi('আদায় ও বাকি বিভাজন', 'Collection vs Due')}
              />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="positive">
                  {bi('নগদ / ডিজিটাল আদায়', 'Cash / Digital Collected')}
                </AppText>
                <CurrencyText
                  paisa={data.salesCollectedPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="negative">
                  {bi('নতুন বাকি বিক্রি', 'New Credit Due')}
                </AppText>
                <CurrencyText
                  paisa={data.salesDuePaisa}
                  weight="semibold"
                  color="negative"
                />
              </View>
            </View>
          </AppCard>
        </View>
      ) : section === 'products' ? (
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                'সর্বাধিক বিক্রিত পণ্য ও লাভ',
                'Best Selling Products & Profit'
              )}
            />
            {data.bestSellingProducts.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  icon={
                    <TrendingUp
                      size={20}
                      strokeWidth={1.5}
                      color={colors.textMuted}
                    />
                  }
                  title={bi(
                    'এই সময়ে বিক্রিত পণ্যের ডেটা নেই',
                    'No product sales in this period'
                  )}
                  description={bi(
                    'বিক্রি হলে শীর্ষ পণ্যের তালিকা দেখাবে।',
                    'Top performing products will appear once sales are made.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="md">
                <View style={{ gap: spacing.md }}>
                  {data.bestSellingProducts.map((item, idx) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((item.revenuePaisa / maxBestSellerRev) * 100)
                    );
                    return (
                      <View key={item.productId} style={{ gap: 4 }}>
                        <View style={styles.rankTopRow}>
                          <AppText
                            variant="secondary"
                            weight="medium"
                            numberOfLines={1}
                            style={{ flex: 1 }}
                          >
                            {digits(idx + 1)}. {item.productName}
                          </AppText>
                          <CurrencyText
                            paisa={item.revenuePaisa}
                            variant="secondary"
                            weight="semibold"
                          />
                        </View>
                        <View
                          style={[
                            styles.barTrack,
                            {
                              backgroundColor: colors.surfaceRaised,
                              borderRadius: radius.xs,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: `${widthPct}%`,
                                backgroundColor:
                                  idx === 0 ? colors.accent : colors.positive,
                                borderRadius: radius.xs,
                              },
                            ]}
                          />
                        </View>
                        <View style={styles.rankMetaRow}>
                          <AppText variant="caption" color="muted">
                            {bi('বিক্রি:', 'Sold:')}{' '}
                            {formatQuantity(item.soldBaseQty, item.baseUnit)}
                          </AppText>
                          <AppText variant="caption" color="positive">
                            {bi('মুনাফা:', 'Profit:')}{' '}
                            <CurrencyText
                              paisa={item.profitPaisa}
                              variant="caption"
                              color={
                                item.profitPaisa >= 0 ? 'positive' : 'negative'
                              }
                            />
                          </AppText>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </AppCard>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                `কম স্টক রিপোর্ট (${digits(data.lowStockProducts.length)})`,
                `Low Stock Report (${digits(data.lowStockProducts.length)})`
              )}
              actionLabel={bi('ইনভেন্টরি', 'Inventory')}
              onActionPress={() => router.push(ROUTES.inventory.index)}
            />
            {data.lowStockProducts.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title={bi('কম স্টক পণ্য নেই', 'No low stock products')}
                  description={bi(
                    'সব সক্রিয় পণ্যের স্টক সীমার উপরে আছে।',
                    'All active products are above minimum stock levels.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.lowStockProducts.map((item, idx) => {
                  const isOut = item.currentStock <= 0;
                  return (
                    <React.Fragment key={item.productId}>
                      <ListItem
                        title={item.productName}
                        subtitle={`${bi('ন্যূনতম:', 'Minimum:')} ${formatQuantity(
                          item.minStock,
                          item.baseUnit
                        )}`}
                        leftIcon={
                          <AlertTriangle
                            size={17}
                            strokeWidth={1.5}
                            color={isOut ? colors.negative : colors.warning}
                          />
                        }
                        rightContent={
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <AppBadge
                              label={
                                isOut
                                  ? t('common.outOfStock')
                                  : formatQuantity(
                                      item.currentStock,
                                      item.baseUnit
                                    )
                              }
                              tone={isOut ? 'negative' : 'warning'}
                            />
                            <AppText variant="caption" color="muted">
                              {bi('রি-অর্ডার:', 'Reorder:')}{' '}
                              <CurrencyText
                                paisa={item.reorderCostPaisa}
                                variant="caption"
                              />
                            </AppText>
                          </View>
                        }
                        onPress={() =>
                          router.push(ROUTES.products.detail(item.productId))
                        }
                      />
                      {idx < data.lowStockProducts.length - 1 ? (
                        <AppDivider />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </AppCard>
            )}
          </View>
        </View>
      ) : section === 'purchase_expense' ? (
        <View style={{ gap: spacing.lg }}>
          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label={bi('মোট ক্রয়', 'Total Purchases')}
              amountPaisa={data.purchasesTotalPaisa}
              comparisonText={bi(
                `${digits(data.purchasesCount)}টি চালান`,
                `${digits(data.purchasesCount)} bills`
              )}
              style={styles.halfCol}
            />
            <AppStatCard
              label={bi('মোট খরচ', 'Total Expenses')}
              amountPaisa={data.expensesTotalPaisa}
              valueColor="warning"
              comparisonText={bi(
                `${digits(data.expenseCategories.length)}টি খাত`,
                `${digits(data.expenseCategories.length)} categories`
              )}
              style={styles.halfCol}
            />
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title={bi('ক্রয় বিবরণী', 'Purchase Summary')}
                actionLabel={bi('ক্রয় তালিকা', 'Purchases')}
                onActionPress={() => router.push(ROUTES.purchases.index)}
              />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('পরিশোধিত ক্রয় মূল্য', 'Paid Purchase Amount')}
                </AppText>
                <CurrencyText
                  paisa={data.purchasesPaidPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('সাপ্লায়ার বকেয়া দেনা', 'Supplier Payable Due')}
                </AppText>
                <CurrencyText
                  paisa={data.purchasesDuePaisa}
                  weight="semibold"
                  color="warning"
                />
              </View>
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('খাতভিত্তিক খরচ রিপোর্ট', 'Expense by Category')}
              actionLabel={bi('সব খরচ', 'All Expenses')}
              onActionPress={() => router.push(ROUTES.expenses.index)}
            />
            {data.expenseCategories.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  icon={
                    <BarChart3
                      size={20}
                      strokeWidth={1.5}
                      color={colors.textMuted}
                    />
                  }
                  title={bi(
                    'এই সময়ে কোনো খরচ নেই',
                    'No expenses in this period'
                  )}
                  description={bi(
                    'খরচ যুক্ত হলে খাতভিত্তিক বিশ্লেষণ দেখাবে।',
                    'Category breakdown appears once expenses are recorded.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="md">
                <View style={{ gap: spacing.md }}>
                  {data.expenseCategories.map((cat) => {
                    const widthPct = Math.max(
                      6,
                      Math.round((cat.totalPaisa / maxExpCat) * 100)
                    );
                    return (
                      <View key={cat.categoryId} style={{ gap: 4 }}>
                        <View style={styles.rankTopRow}>
                          <AppText variant="secondary" weight="medium">
                            {cat.categoryName} ({digits(cat.count)})
                          </AppText>
                          <CurrencyText
                            paisa={cat.totalPaisa}
                            variant="secondary"
                            weight="semibold"
                            color="warning"
                          />
                        </View>
                        <View
                          style={[
                            styles.barTrack,
                            {
                              backgroundColor: colors.surfaceRaised,
                              borderRadius: radius.xs,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: `${widthPct}%`,
                                backgroundColor: colors.warning,
                                borderRadius: radius.xs,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </AppCard>
            )}
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                `কাস্টমার বাকি রিপোর্ট (${digits(data.customerDues.length)})`,
                `Customer Due Report (${digits(data.customerDues.length)})`
              )}
            />
            {data.customerDues.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title={bi('কোনো কাস্টমার বাকি নেই', 'No customer dues')}
                  description={bi(
                    'সব কাস্টমারের হিসাব পরিশোধিত।',
                    'All customer accounts are settled.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.customerDues.map((c, idx) => (
                  <React.Fragment key={c.id}>
                    <ListItem
                      title={c.name}
                      subtitle={digits(c.subtitle)}
                      leftIcon={
                        <User
                          size={17}
                          strokeWidth={1.5}
                          color={colors.textSecondary}
                        />
                      }
                      rightContent={
                        <CurrencyText
                          paisa={c.balancePaisa}
                          weight="semibold"
                          color="negative"
                        />
                      }
                      showChevron
                      onPress={() => router.push(ROUTES.customers.detail(c.id))}
                    />
                    {idx < data.customerDues.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                ))}
              </AppCard>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                `সাপ্লায়ার দেনা রিপোর্ট (${digits(data.supplierPayables.length)})`,
                `Supplier Payable Report (${digits(data.supplierPayables.length)})`
              )}
            />
            {data.supplierPayables.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title={bi('কোনো সাপ্লায়ার দেনা নেই', 'No supplier payables')}
                  description={bi(
                    'সব সাপ্লায়ার পাওনা পরিশোধিত।',
                    'All supplier balances are settled.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.supplierPayables.map((sp, idx) => (
                  <React.Fragment key={sp.id}>
                    <ListItem
                      title={sp.name}
                      subtitle={sp.subtitle}
                      leftIcon={
                        <Building2
                          size={17}
                          strokeWidth={1.5}
                          color={colors.textSecondary}
                        />
                      }
                      rightContent={
                        <CurrencyText
                          paisa={sp.balancePaisa}
                          weight="semibold"
                          color="warning"
                        />
                      }
                      showChevron
                      onPress={() => router.push(ROUTES.suppliers.detail(sp.id))}
                    />
                    {idx < data.supplierPayables.length - 1 ? (
                      <AppDivider />
                    ) : null}
                  </React.Fragment>
                ))}
              </AppCard>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('পেমেন্ট মাধ্যম রিপোর্ট', 'Payment Method Report')}
              actionLabel={bi('সব পেমেন্ট', 'All Payments')}
              onActionPress={() => router.push(ROUTES.payments.index)}
            />
            {data.paymentMethods.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title={bi(
                    'এই সময়ে কোনো পেমেন্ট লেনদেন নেই',
                    'No payment transactions in this period'
                  )}
                  description={bi(
                    'পেমেন্ট রেকর্ড যুক্ত হলে মাধ্যমভিত্তিক হিসাব দেখাবে।',
                    'Payment breakdown by method will appear here.'
                  )}
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.paymentMethods.map((pm, idx) => (
                  <React.Fragment key={pm.method}>
                    <ListItem
                      title={bi(
                        `${getPaymentMethodLabel(pm.method, locale)} (${digits(pm.count)}টি লেনদেন)`,
                        `${getPaymentMethodLabel(pm.method, locale)} (${digits(pm.count)} txns)`
                      )}
                      subtitle={`${bi('প্রদান:', 'Paid Out:')} ৳ ${digits(
                        Math.round(pm.totalOutPaisa / 100)
                      )}`}
                      rightContent={
                        <CurrencyText
                          paisa={pm.totalInPaisa}
                          weight="semibold"
                          color="positive"
                        />
                      }
                    />
                    {idx < data.paymentMethods.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                ))}
              </AppCard>
            )}
          </View>
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  kpiRow: {
    flexDirection: 'row',
  },
  halfCol: {
    flex: 1,
  },
  pnlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rankTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rankMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barTrack: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
  },
});
