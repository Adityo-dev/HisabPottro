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
import { ROUTES } from '@/lib/constants/routes';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatPercent, formatQuantity } from '@/lib/utils/number';

import { useReportsOverviewQuery } from '../hooks/useReports';

const PERIOD_TABS = [
  { id: 'today', label: 'দিন' },
  { id: 'week', label: 'সপ্তাহ' },
  { id: 'month', label: 'মাস' },
  { id: 'year', label: 'বছর' },
] as const;

type ReportSection = 'pnl' | 'products' | 'purchase_expense' | 'parties_pay';

const REPORT_SECTIONS = [
  { id: 'pnl', label: 'বিক্রি ও লাভ' },
  { id: 'products', label: 'পণ্য ও স্টক' },
  { id: 'purchase_expense', label: 'ক্রয় ও খরচ' },
  { id: 'parties_pay', label: 'বাকি ও পেমেন্ট' },
] as const;

export function ReportsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();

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
          title="রিপোর্ট ও বিশ্লেষণ"
          subtitle="লাভ-ক্ষতি, বিক্রি, ক্রয়, খরচ, স্টক ও বাকি রিপোর্ট"
          showBack
        />
      }
    >
      <AppSegmentedTabs<DashboardDatePreset>
        options={PERIOD_TABS}
        selectedId={preset}
        onSelect={setPreset}
      />

      <FilterBar<ReportSection>
        options={REPORT_SECTIONS}
        selectedId={section}
        onSelect={setSection}
      />

      {query.isLoading ? (
        <LoadingState label="রিপোর্ট হিসাব প্রস্তুত হচ্ছে" />
      ) : query.isError || !data ? (
        <ErrorState
          title="রিপোর্ট লোড করা যায়নি"
          onRetry={() => void query.refetch()}
        />
      ) : section === 'pnl' ? (
        <View style={{ gap: spacing.lg }}>
          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label="মোট বিক্রি"
              amountPaisa={data.salesTotalPaisa}
              comparisonText={`${toBengaliDigits(data.salesCount)}টি চালান`}
              style={styles.halfCol}
            />
            <AppStatCard
              label="নিট লাভ"
              amountPaisa={data.netProfitPaisa}
              valueColor={data.netProfitPaisa >= 0 ? 'positive' : 'negative'}
              comparisonText={`মার্জিন: ${formatPercent(data.netMarginPercent, 1)}`}
              comparisonTone={data.netProfitPaisa >= 0 ? 'positive' : 'negative'}
              style={styles.halfCol}
            />
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title="লাভ ও ক্ষতি বিবরণী (P&L)" />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  মোট বিক্রয় আয়
                </AppText>
                <CurrencyText paisa={data.salesTotalPaisa} weight="semibold" />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  পণ্য ক্রয়মূল্য (COGS)
                </AppText>
                <CurrencyText paisa={-data.cogsPaisa} color="secondary" />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" weight="medium">
                  মোট মুনাফা ({formatPercent(data.grossMarginPercent, 1)})
                </AppText>
                <CurrencyText
                  paisa={data.grossProfitPaisa}
                  weight="semibold"
                  color={data.grossProfitPaisa >= 0 ? 'positive' : 'negative'}
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  দোকানের পরিচালনা খরচ
                </AppText>
                <CurrencyText
                  paisa={-data.expensesTotalPaisa}
                  color="warning"
                />
              </View>
              <AppDivider />
              <View style={styles.pnlRow}>
                <AppText variant="body" weight="semibold">
                  নিট লাভ / ক্ষতি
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
              <AppSectionHeader title="বিক্রি ও খরচের ধারা" />
              <AppBarChart
                data={data.chartSeries.map((pt) => ({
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
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title="আদায় ও বাকি বিভাজন" />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="positive">
                  নগদ / ডিজিটাল আদায়
                </AppText>
                <CurrencyText
                  paisa={data.salesCollectedPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="negative">
                  নতুন বাকি বিক্রি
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
            <AppSectionHeader title="সর্বাধিক বিক্রিত পণ্য ও লাভ" />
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
                  title="এই সময়ে বিক্রিত পণ্যের ডেটা নেই"
                  description="বিক্রি হলে শীর্ষ পণ্যের তালিকা দেখাবে।"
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
                            {toBengaliDigits(idx + 1)}. {item.productName}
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
                            বিক্রি: {formatQuantity(item.soldBaseQty, item.baseUnit)}
                          </AppText>
                          <AppText variant="caption" color="positive">
                            মুনাফা:{' '}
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
              title={`কম স্টক রিপোর্ট (${toBengaliDigits(data.lowStockProducts.length)})`}
              actionLabel="ইনভেন্টরি"
              onActionPress={() => router.push(ROUTES.inventory.index)}
            />
            {data.lowStockProducts.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title="কম স্টক পণ্য নেই"
                  description="সব সক্রিয় পণ্যের স্টক সীমার উপরে আছে।"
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
                        subtitle={`ন্যূনতম: ${formatQuantity(item.minStock, item.baseUnit)}`}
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
                                  ? 'স্টক শেষ'
                                  : formatQuantity(
                                      item.currentStock,
                                      item.baseUnit
                                    )
                              }
                              tone={isOut ? 'negative' : 'warning'}
                            />
                            <AppText variant="caption" color="muted">
                              রি-অর্ডার:{' '}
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
              label="মোট ক্রয়"
              amountPaisa={data.purchasesTotalPaisa}
              comparisonText={`${toBengaliDigits(data.purchasesCount)}টি চালান`}
              style={styles.halfCol}
            />
            <AppStatCard
              label="মোট খরচ"
              amountPaisa={data.expensesTotalPaisa}
              valueColor="warning"
              comparisonText={`${toBengaliDigits(data.expenseCategories.length)}টি খাত`}
              style={styles.halfCol}
            />
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader
                title="ক্রয় বিবরণী"
                actionLabel="ক্রয় তালিকা"
                onActionPress={() => router.push(ROUTES.purchases.index)}
              />
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  পরিশোধিত ক্রয় মূল্য
                </AppText>
                <CurrencyText
                  paisa={data.purchasesPaidPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              <View style={styles.pnlRow}>
                <AppText variant="secondary" color="secondary">
                  সাপ্লায়ার বকেয়া দেনা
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
              title="খাতভিত্তিক খরচ রিপোর্ট"
              actionLabel="সব খরচ"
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
                  title="এই সময়ে কোনো খরচ নেই"
                  description="খরচ যুক্ত হলে খাতভিত্তিক বিশ্লেষণ দেখাবে।"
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
                            {cat.categoryName} ({toBengaliDigits(cat.count)})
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
              title={`কাস্টমার বাকি রিপোর্ট (${toBengaliDigits(data.customerDues.length)})`}
            />
            {data.customerDues.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title="কোনো কাস্টমার বাকি নেই"
                  description="সব কাস্টমারের হিসাব পরিশোধিত।"
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.customerDues.map((c, idx) => (
                  <React.Fragment key={c.id}>
                    <ListItem
                      title={c.name}
                      subtitle={toBengaliDigits(c.subtitle)}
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
              title={`সাপ্লায়ার দেনা রিপোর্ট (${toBengaliDigits(data.supplierPayables.length)})`}
            />
            {data.supplierPayables.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title="কোনো সাপ্লায়ার দেনা নেই"
                  description="সব সাপ্লায়ার পাওনা পরিশোধিত।"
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
              title="পেমেন্ট মাধ্যম রিপোর্ট"
              actionLabel="সব পেমেন্ট"
              onActionPress={() => router.push(ROUTES.payments.index)}
            />
            {data.paymentMethods.length === 0 ? (
              <AppCard padding="md">
                <EmptyState
                  title="এই সময়ে কোনো পেমেন্ট লেনদেন নেই"
                  description="পেমেন্ট রেকর্ড যুক্ত হলে মাধ্যমভিত্তিক হিসাব দেখাবে।"
                />
              </AppCard>
            ) : (
              <AppCard padding="none">
                {data.paymentMethods.map((pm, idx) => (
                  <React.Fragment key={pm.method}>
                    <ListItem
                      title={`${pm.label} (${toBengaliDigits(pm.count)}টি লেনদেন)`}
                      subtitle={`প্রদান: ৳ ${toBengaliDigits(Math.round(pm.totalOutPaisa / 100))}`}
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
