import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppBadge, AppCard, AppText, CurrencyText } from '@/components';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { toBengaliDigits } from '@/lib/utils/digits';

import type { DashboardSummary } from '../types/dashboard.types';

const PRESET_LABEL: Record<DashboardDatePreset, string> = {
  today: 'আজকের',
  week: 'সপ্তাহের',
  month: 'মাসের',
  year: 'বছরের',
};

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
  const prefix = PRESET_LABEL[datePreset];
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
            {prefix} ব্যবসায়িক সারসংক্ষেপ
          </AppText>
          <AppBadge
            label={`${toBengaliDigits(summary.periodSalesCount)}টি চালান`}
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
              {prefix} বিক্রি
            </AppText>
            <CurrencyText
              paisa={summary.periodSalesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="positive">
              {toBengaliDigits(summary.periodSalesCount)}টি চালান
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
              {prefix} ক্রয়
            </AppText>
            <CurrencyText
              paisa={summary.periodPurchasesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="secondary">
              স্টক ক্রয়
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
              {prefix} খরচ
            </AppText>
            <CurrencyText
              paisa={summary.periodExpensesPaisa}
              variant="figure"
              weight="semibold"
              numberOfLines={1}
            />
            <AppText variant="caption" color="warning">
              পরিচালনা ব্যয়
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
              {prefix} নিট লাভ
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
              {profitPositive ? 'খরচ বাদে আয়' : 'খরচ বেশি'}
            </AppText>
          </Pressable>
        </View>
      </AppCard>

      <AppCard padding="md" onPress={onPressParties}>
        <View style={{ gap: spacing.sm }}>
          <View style={styles.capitalHeader}>
            <AppText variant="secondary" weight="semibold" color="secondary">
              বাকি ও দেনা অবস্থান
            </AppText>
            <AppText variant="caption" color="accent" weight="medium">
              খাতা দেখুন
            </AppText>
          </View>

          <View style={styles.capitalColumns}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color="muted">
                কাস্টমার বাকি (পাওনা)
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
                সাপ্লায়ার পাওনা (দেনা)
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
              মোট সক্রিয় পণ্য
            </AppText>
            <AppText variant="title" weight="semibold" tabular>
              {toBengaliDigits(summary.totalProductsCount)}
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
              কম স্টক পণ্য
            </AppText>
            <AppText
              variant="title"
              weight="semibold"
              color={summary.lowStockCount > 0 ? 'warning' : 'primary'}
              tabular
            >
              {toBengaliDigits(summary.lowStockCount)}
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
              স্টক শেষ
            </AppText>
            <AppText
              variant="title"
              weight="semibold"
              color={summary.outOfStockCount > 0 ? 'negative' : 'positive'}
              tabular
            >
              {toBengaliDigits(summary.outOfStockCount)}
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
