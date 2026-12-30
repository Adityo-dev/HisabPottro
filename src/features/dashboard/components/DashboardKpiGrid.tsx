import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppStatCard } from '@/components';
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
  readonly onPressProducts: () => void;
  readonly onPressParties: () => void;
  readonly onPressMore: () => void;
}

export function DashboardKpiGrid({
  summary,
  datePreset,
  onPressSales,
  onPressProducts,
  onPressParties,
  onPressMore,
}: DashboardKpiGridProps) {
  const { spacing } = useAppTheme();
  const prefix = PRESET_LABEL[datePreset];
  const profitPositive = summary.periodNetProfitPaisa >= 0;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <AppStatCard
          label={`${prefix} বিক্রি`}
          amountPaisa={summary.periodSalesPaisa}
          comparisonText={`${toBengaliDigits(summary.periodSalesCount)}টি চালান`}
          comparisonTone="positive"
          onPress={onPressSales}
          style={styles.card}
        />
        <AppStatCard
          label={`${prefix} ক্রয়`}
          amountPaisa={summary.periodPurchasesPaisa}
          comparisonText="স্টক ক্রয়"
          onPress={onPressMore}
          style={styles.card}
        />
      </View>

      <View style={[styles.row, { gap: spacing.md }]}>
        <AppStatCard
          label={`${prefix} খরচ`}
          amountPaisa={summary.periodExpensesPaisa}
          comparisonText="পরিচালনা ব্যয়"
          comparisonTone="warning"
          onPress={onPressMore}
          style={styles.card}
        />
        <AppStatCard
          label={`${prefix} নিট লাভ`}
          amountPaisa={summary.periodNetProfitPaisa}
          comparisonText={profitPositive ? 'খরচ বাদে আয়' : 'খরচ বেশি'}
          comparisonTone={profitPositive ? 'positive' : 'negative'}
          valueColor={profitPositive ? 'positive' : 'negative'}
          onPress={onPressMore}
          style={styles.card}
        />
      </View>

      <View style={[styles.row, { gap: spacing.md }]}>
        <AppStatCard
          label="কাস্টমার বাকি"
          amountPaisa={summary.customerReceivablesPaisa}
          comparisonText="পাওনা আদায়যোগ্য"
          comparisonTone={
            summary.customerReceivablesPaisa > 0 ? 'warning' : 'neutral'
          }
          onPress={onPressParties}
          style={styles.card}
        />
        <AppStatCard
          label="সাপ্লায়ার পাওনা"
          amountPaisa={summary.supplierPayablesPaisa}
          comparisonText="পরিশোধযোগ্য"
          onPress={onPressParties}
          style={styles.card}
        />
      </View>

      <View style={[styles.row, { gap: spacing.md }]}>
        <AppStatCard
          label="মোট সক্রিয় পণ্য"
          valueText={toBengaliDigits(summary.totalProductsCount)}
          comparisonText="ক্যাটালগে সক্রিয়"
          onPress={onPressProducts}
          style={styles.card}
        />
        <AppStatCard
          label="কম স্টক পণ্য"
          valueText={toBengaliDigits(summary.lowStockCount)}
          comparisonText={
            summary.outOfStockCount > 0
              ? `${toBengaliDigits(summary.outOfStockCount)}টি স্টক শেষ`
              : 'স্টক সতর্কতা'
          }
          comparisonTone={summary.lowStockCount > 0 ? 'negative' : 'positive'}
          valueColor={summary.lowStockCount > 0 ? 'negative' : 'primary'}
          onPress={onPressProducts}
          style={styles.card}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  card: {
    flex: 1,
  },
});
