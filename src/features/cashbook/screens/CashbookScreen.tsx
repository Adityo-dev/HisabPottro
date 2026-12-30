import { ArrowDownLeft, ArrowUpRight, BookOpen, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppSegmentedTabs,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  ListItem,
  LoadingState,
} from '@/components';
import {
  PAYMENT_METHOD_LABELS,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { useDebounce } from '@/lib/hooks/useDebounce';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import { CashEntrySheet } from '../components/CashEntrySheet';
import { useCashbookOverviewQuery } from '../hooks/useCashbook';

const PERIOD_TABS = [
  { id: 'today', label: 'আজ' },
  { id: 'week', label: 'সপ্তাহ' },
  { id: 'month', label: 'মাস' },
  { id: 'year', label: 'বছর' },
] as const;

const TYPE_FILTERS = [
  { id: 'all', label: 'সকল' },
  { id: 'in', label: 'ক্যাশ ইন' },
  { id: 'out', label: 'ক্যাশ আউট' },
] as const;

export function CashbookScreen() {
  const { colors, radius, spacing } = useAppTheme();

  const [preset, setPreset] = useState<DashboardDatePreset>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | 'in' | 'out'>('all');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodCode | 'all'>('all');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const [entrySheetOpen, setEntrySheetOpen] = useState(false);
  const [entryInitialType, setEntryInitialType] = useState<'CASH_IN' | 'CASH_OUT'>(
    'CASH_IN'
  );

  const query = useCashbookOverviewQuery({
    preset,
    typeFilter,
    method: selectedMethod,
    search: debouncedSearch,
  });

  const data = query.data;

  return (
    <AppScreen
      header={
        <AppHeader
          title="ক্যাশবুক"
          subtitle="দৈনিক নগদ জমা, খরচ ও অ্যাকাউন্ট ব্যালেন্স"
          showBack
          rightAction={
            <AppButton
              label="নতুন এন্ট্রি"
              size="sm"
              leftIcon={
                <Plus
                  size={15}
                  strokeWidth={2}
                  color={colors.primaryActionText}
                />
              }
              onPress={() => {
                setEntryInitialType('CASH_IN');
                setEntrySheetOpen(true);
              }}
            />
          }
        />
      }
    >
      <AppSegmentedTabs<DashboardDatePreset>
        options={PERIOD_TABS}
        selectedId={preset}
        onSelect={setPreset}
      />

      <AppCard padding="none">
        <View
          style={[
            styles.blotterRow,
            {
              borderBottomColor: colors.border,
              borderBottomWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          <View
            style={[
              styles.blotterCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                padding: spacing.md,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              প্রারম্ভিক ব্যালেন্স
            </AppText>
            <CurrencyText
              paisa={data?.openingBalancePaisa ?? 0}
              variant="subhead"
              weight="semibold"
            />
          </View>
          <View style={[styles.blotterCell, { padding: spacing.md }]}>
            <AppText variant="caption" color="muted">
              সমাপনী ব্যালেন্স
            </AppText>
            <CurrencyText
              paisa={data?.closingBalancePaisa ?? 0}
              variant="subhead"
              weight="semibold"
              color={
                (data?.closingBalancePaisa ?? 0) >= 0 ? 'positive' : 'negative'
              }
            />
          </View>
        </View>

        <View style={styles.blotterRow}>
          <View
            style={[
              styles.blotterCell,
              {
                borderRightColor: colors.border,
                borderRightWidth: StyleSheet.hairlineWidth,
                padding: spacing.md,
              },
            ]}
          >
            <AppText variant="caption" color="muted">
              ক্যাশ ইন (জমা)
            </AppText>
            <CurrencyText
              paisa={data?.cashInPaisa ?? 0}
              variant="figure"
              weight="semibold"
              color="positive"
            />
          </View>
          <View style={[styles.blotterCell, { padding: spacing.md }]}>
            <AppText variant="caption" color="muted">
              ক্যাশ আউট (প্রদান)
            </AppText>
            <CurrencyText
              paisa={data?.cashOutPaisa ?? 0}
              variant="figure"
              weight="semibold"
              color="negative"
            />
          </View>
        </View>
      </AppCard>

      <View style={[styles.quickRow, { gap: spacing.sm }]}>
        <AppButton
          label="+ ক্যাশ ইন"
          variant="primary"
          size="sm"
          onPress={() => {
            setEntryInitialType('CASH_IN');
            setEntrySheetOpen(true);
          }}
          style={styles.halfBtn}
        />
        <AppButton
          label="- ক্যাশ আউট"
          variant="secondary"
          size="sm"
          onPress={() => {
            setEntryInitialType('CASH_OUT');
            setEntrySheetOpen(true);
          }}
          style={styles.halfBtn}
        />
      </View>

      {data ? (
        <View style={{ gap: spacing.xs }}>
          <AppSectionHeader
            title="পেমেন্ট অ্যাকাউন্ট ব্যালেন্স"
            actionLabel={selectedMethod !== 'all' ? 'সব মাধ্যম' : undefined}
            onActionPress={() => setSelectedMethod('all')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.accountRow, { gap: spacing.sm }]}
          >
            {data.accounts.map((acc) => {
              const active = selectedMethod === acc.method;
              return (
                <Pressable
                  key={acc.method}
                  accessibilityRole="button"
                  onPress={() =>
                    setSelectedMethod((prev) =>
                      prev === acc.method ? 'all' : acc.method
                    )
                  }
                  style={[
                    styles.accountCard,
                    {
                      backgroundColor: active
                        ? colors.primaryActionBg
                        : colors.surface,
                      borderColor: active
                        ? colors.primaryActionBg
                        : colors.borderStrong,
                      borderRadius: radius.md,
                      padding: spacing.md,
                      gap: 4,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    style={{
                      color: active
                        ? colors.primaryActionText
                        : colors.textSecondary,
                    }}
                  >
                    {acc.label}
                  </AppText>
                  <CurrencyText
                    paisa={acc.balancePaisa}
                    variant="subhead"
                    weight="semibold"
                    style={{
                      color: active
                        ? colors.primaryActionText
                        : acc.balancePaisa >= 0
                          ? colors.positive
                          : colors.negative,
                    }}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="খাত, মাধ্যম বা নোট খুঁজুন"
      />

      <FilterBar<'all' | 'in' | 'out'>
        options={TYPE_FILTERS}
        selectedId={typeFilter}
        onSelect={setTypeFilter}
      />

      {query.isLoading ? (
        <LoadingState label="ক্যাশবুক লোড হচ্ছে" />
      ) : query.isError ? (
        <ErrorState
          title="ক্যাশবুক তথ্য লোড করা যায়নি"
          onRetry={() => void query.refetch()}
        />
      ) : !data || data.entries.length === 0 ? (
        <EmptyState
          icon={
            <BookOpen size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title="এই সময়ে কোনো ক্যাশ লেনদেন নেই"
          description="বিক্রি, ক্রয়, খরচ বা ম্যানুয়াল এন্ট্রি এখানে যুক্ত হবে।"
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={`ক্যাশ লেনদেন (${toBengaliDigits(data.entries.length)})`}
          />
          <AppCard padding="none">
            {data.entries.map((item, idx) => {
              const isIn =
                item.entryType === 'CASH_IN' || item.entryType === 'OPENING';
              return (
                <React.Fragment key={item.id}>
                  <ListItem
                    title={item.categoryLabel}
                    subtitle={`${formatDateTimeBn(item.entryAt)}${item.note ? ` · ${item.note}` : ''}`}
                    leftIcon={
                      isIn ? (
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
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <CurrencyText
                          paisa={item.amountPaisa}
                          weight="semibold"
                          color={isIn ? 'positive' : 'negative'}
                        />
                        <AppBadge
                          label={
                            PAYMENT_METHOD_LABELS[item.paymentMethod] ??
                            item.paymentMethod
                          }
                          tone={isIn ? 'positive' : 'neutral'}
                        />
                      </View>
                    }
                  />
                  {idx < data.entries.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              );
            })}
          </AppCard>
        </View>
      )}

      <CashEntrySheet
        visible={entrySheetOpen}
        initialType={entryInitialType}
        onClose={() => setEntrySheetOpen(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  blotterRow: {
    flexDirection: 'row',
  },
  blotterCell: {
    flex: 1,
    gap: 2,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
  accountRow: {
    flexDirection: 'row',
  },
  accountCard: {
    minWidth: 124,
    borderWidth: 1,
  },
});
