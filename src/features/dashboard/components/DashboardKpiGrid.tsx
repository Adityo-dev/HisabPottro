import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppBadge, AppCard, AppText, CurrencyText } from '@/components';
import { useTranslation } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';

import type { DashboardSummary } from '../types/dashboard.types';

export interface DashboardKpiGridProps {
  readonly summary: DashboardSummary;
  readonly datePreset: DashboardDatePreset;
  readonly onPressSales: () => void;
  readonly onPressPurchases?: () => void;
  readonly onPressExpenses?: () => void;
  readonly onPressReports?: () => void;
  readonly onPressProducts: () => void;
  readonly onPressParties: () => void;
  readonly onPressMore: () => void;
}

export function DashboardKpiGrid({
  summary,
  datePreset,
  onPressSales,
  onPressPurchases,
  onPressExpenses,
  onPressReports,
  onPressProducts,
  onPressParties,
  onPressMore,
}: DashboardKpiGridProps) {
  const { colors, radius, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const prefixMap: Record<DashboardDatePreset, string> = {
    today: bi('আজকের', "Today's"),
    week: bi('সপ্তাহের', 'Weekly'),
    month: bi('মাসের', 'Monthly'),
    year: bi('বছরের', 'Yearly'),
  };
  const prefix = prefixMap[datePreset];
  const profitPositive = summary.periodNetProfitPaisa >= 0;

  const receivable = Math.max(0, summary.customerReceivablesPaisa);
  const payable = Math.max(0, summary.supplierPayablesPaisa);
  const capitalTotal = receivable + payable;
  const receivableRatio =
    capitalTotal > 0 ? Math.max(0.08, Math.min(0.92, receivable / capitalTotal)) : 0.5;

  return (
    <View style={{ gap: spacing.md }}>
      <AppCard padding="none">
        <View
          style={[
            styles.blotterHeader,
            {
              borderBottomColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm + 2,
            },
          ]}
        >
          <AppText variant="secondary" weight="semibold" color="secondary">
            {bi(`${prefix} ব্যবসায়িক সারসংক্ষেপ`, `${prefix} Business Summary`)}
          </AppText>
          <AppBadge
            label={bi(
              `${digits(summary.periodSalesCount)}টি চালান`,
              `${digits(summary.periodSalesCount)} invoices`
            )}
            tone="positive"
          />
        </View>

        <View
          style={[
            styles.blotterRow,
            { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={onPressSales}
            style={({ pressed }) => [
              styles.blotterCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                padding: spacing.lg,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi(`${prefix} বিক্রি`, `${prefix} Sales`)}
            </AppText>
            <CurrencyText
              paisa={summary.periodSalesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="positive">
              {bi(
                `${digits(summary.periodSalesCount)}টি চালান`,
                `${digits(summary.periodSalesCount)} invoices`
              )}
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onPressPurchases ?? onPressMore}
            style={({ pressed }) => [
              styles.blotterCell,
              {
                padding: spacing.lg,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi(`${prefix} ক্রয়`, `${prefix} Purchases`)}
            </AppText>
            <CurrencyText
              paisa={summary.periodPurchasesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="secondary">
              {bi('স্টক ক্রয়', 'Stock purchase')}
            </AppText>
          </Pressable>
        </View>

        <View style={styles.blotterRow}>
          <Pressable
            accessibilityRole="button"
            onPress={onPressExpenses ?? onPressMore}
            style={({ pressed }) => [
              styles.blotterCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                padding: spacing.lg,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi(`${prefix} খরচ`, `${prefix} Expenses`)}
            </AppText>
            <CurrencyText
              paisa={summary.periodExpensesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="warning">
              {bi('পরিচালনা ব্যয়', 'Operating cost')}
            </AppText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onPressReports ?? onPressMore}
            style={({ pressed }) => [
              styles.blotterCell,
              {
                padding: spacing.lg,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi(`${prefix} নিট লাভ`, `${prefix} Net Profit`)}
            </AppText>
            <CurrencyText
              paisa={summary.periodNetProfitPaisa}
              variant="figure"
              weight="semibold"
              color={profitPositive ? 'positive' : 'negative'}
              numberOfLines={1}
            />
            <AppText
              variant="caption"
              color={profitPositive ? 'positive' : 'negative'}
            >
              {profitPositive
                ? bi('খরচ বাদে আয়', 'After expenses')
                : bi('খরচ বেশি', 'Loss in period')}
            </AppText>
          </Pressable>
        </View>
      </AppCard>

      <AppCard padding="md" onPress={onPressParties}>
        <View style={{ gap: spacing.sm }}>
          <View style={styles.capitalHeader}>
            <AppText variant="secondary" weight="semibold" color="secondary">
              {bi('বাকি ও দেনা অবস্থান', 'Receivables & Payables')}
            </AppText>
            <AppText variant="caption" color="accent" weight="medium">
              {bi('খাতা দেখুন', 'Open Book')}
            </AppText>
          </View>

          <View style={styles.capitalColumns}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color="muted">
                {bi('কাস্টমার বাকি (পাওনা)', 'Customer Receivables')}
              </AppText>
              <CurrencyText
                paisa={receivable}
                variant="title"
                weight="semibold"
                color={receivable > 0 ? 'positive' : 'primary'}
              />
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end', gap: 2 }}>
              <AppText variant="caption" color="muted">
                {bi('সাপ্লায়ার পাওনা (দেনা)', 'Supplier Payables')}
              </AppText>
              <CurrencyText
                paisa={payable}
                variant="title"
                weight="semibold"
                color={payable > 0 ? 'warning' : 'primary'}
              />
            </View>
          </View>

          <View
            style={[
              styles.splitTrack,
              {
                backgroundColor: colors.warningSubtle,
                borderRadius: radius.xs,
              },
            ]}
          >
            <View
              style={[
                styles.splitFill,
                {
                  width: `${Math.round(receivableRatio * 100)}%`,
                  backgroundColor: colors.positive,
                  borderRadius: radius.xs,
                },
              ]}
            />
          </View>
        </View>
      </AppCard>

      <AppCard padding="none" onPress={onPressProducts}>
        <View style={styles.stockStrip}>
          <View
            style={[
              styles.stockCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi('মোট সক্রিয় পণ্য', 'Active Products')}
            </AppText>
            <AppText variant="title" weight="semibold" tabular>
              {digits(summary.totalProductsCount)}
            </AppText>
          </View>

          <View
            style={[
              styles.stockCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi('কম স্টক পণ্য', 'Low Stock')}
            </AppText>
            <AppText
              variant="title"
              weight="semibold"
              color={summary.lowStockCount > 0 ? 'warning' : 'primary'}
              tabular
            >
              {digits(summary.lowStockCount)}
            </AppText>
          </View>

          <View
            style={[
              styles.stockCell,
              {
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              {bi('স্টক শেষ', 'Out of Stock')}
            </AppText>
            <AppText
              variant="title"
              weight="semibold"
              color={summary.outOfStockCount > 0 ? 'negative' : 'positive'}
              tabular
            >
              {digits(summary.outOfStockCount)}
            </AppText>
          </View>
        </View>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  blotterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  blotterRow: {
    flexDirection: 'row',
  },
  blotterCell: {
    flex: 1,
    gap: 2,
  },
  capitalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  capitalColumns: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  splitTrack: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  splitFill: {
    height: '100%',
  },
  stockStrip: {
    flexDirection: 'row',
  },
  stockCell: {
    flex: 1,
    gap: 2,
  },
});
