import { ArrowDownLeft, ArrowUpRight, BookOpen, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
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
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useTranslation } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { CashEntrySheet } from '../components/CashEntrySheet';
import { useCashbookOverviewQuery } from '../hooks/useCashbook';

export function CashbookScreen() {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();

  const periodTabs = useMemo(
    () => [
      { id: 'today' as const, label: t('common.today') },
      { id: 'week' as const, label: t('common.week') },
      { id: 'month' as const, label: t('common.month') },
      { id: 'year' as const, label: t('common.year') },
    ],
    [t]
  );

  const typeFilters = useMemo(
    () => [
      { id: 'all' as const, label: t('common.all') },
      { id: 'in' as const, label: bi('ক্যাশ ইন', 'Cash In') },
      { id: 'out' as const, label: bi('ক্যাশ আউট', 'Cash Out') },
    ],
    [bi, t]
  );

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
          title={bi('ক্যাশবুক', 'Cashbook')}
          subtitle={bi(
            'দৈনিক নগদ জমা, খরচ ও অ্যাকাউন্ট ব্যালেন্স',
            'Daily cash flow, expenses & account balances'
          )}
          showBack
          rightAction={
            <AppButton
              label={bi('নতুন এন্ট্রি', 'New Entry')}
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
        options={periodTabs}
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
              {bi('প্রারম্ভিক ব্যালেন্স', 'Opening Balance')}
            </AppText>
            <CurrencyText
              paisa={data?.openingBalancePaisa ?? 0}
              variant="subhead"
              weight="semibold"
            />
          </View>
          <View style={[styles.blotterCell, { padding: spacing.md }]}>
            <AppText variant="caption" color="muted">
              {bi('সমাপনী ব্যালেন্স', 'Closing Balance')}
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
              {bi('ক্যাশ ইন (জমা)', 'Cash In')}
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
              {bi('ক্যাশ আউট (প্রদান)', 'Cash Out')}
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
          label={bi('+ ক্যাশ ইন', '+ Cash In')}
          variant="primary"
          size="sm"
          onPress={() => {
            setEntryInitialType('CASH_IN');
            setEntrySheetOpen(true);
          }}
          style={styles.halfBtn}
        />
        <AppButton
          label={bi('- ক্যাশ আউট', '- Cash Out')}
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
            title={bi('পেমেন্ট অ্যাকাউন্ট ব্যালেন্স', 'Account Balances')}
            actionLabel={
              selectedMethod !== 'all'
                ? bi('সব মাধ্যম', 'All Methods')
                : undefined
            }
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
                    {getPaymentMethodLabel(acc.method, locale)}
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
        placeholder={bi(
          'খাত, মাধ্যম বা নোট খুঁজুন',
          'Search category, method or note'
        )}
      />

      <FilterBar<'all' | 'in' | 'out'>
        options={typeFilters}
        selectedId={typeFilter}
        onSelect={setTypeFilter}
      />

      {query.isLoading ? (
        <LoadingState label={bi('ক্যাশবুক লোড হচ্ছে', 'Loading cashbook')} />
      ) : query.isError ? (
        <ErrorState
          title={bi(
            'ক্যাশবুক তথ্য লোড করা যায়নি',
            'Could not load cashbook'
          )}
          onRetry={() => void query.refetch()}
        />
      ) : !data || data.entries.length === 0 ? (
        <EmptyState
          icon={
            <BookOpen size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title={bi(
            'এই সময়ে কোনো ক্যাশ লেনদেন নেই',
            'No cash transactions in this period'
          )}
          description={bi(
            'বিক্রি, ক্রয়, খরচ বা ম্যানুয়াল এন্ট্রি এখানে যুক্ত হবে।',
            'Sales, purchases, expenses, and manual entries appear here.'
          )}
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi(
              `ক্যাশ লেনদেন (${digits(data.entries.length)})`,
              `Cash Transactions (${digits(data.entries.length)})`
            )}
          />
          <AppCard padding="none">
            {data.entries.map((item, idx) => {
              const isIn =
                item.entryType === 'CASH_IN' || item.entryType === 'OPENING';
              return (
                <React.Fragment key={item.id}>
                  <ListItem
                    title={item.categoryLabel}
                    subtitle={`${formatDateTimeBn(item.entryAt, locale)}${item.note ? ` · ${item.note}` : ''}`}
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
                          label={getPaymentMethodLabel(
                            item.paymentMethod,
                            locale
                          )}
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
