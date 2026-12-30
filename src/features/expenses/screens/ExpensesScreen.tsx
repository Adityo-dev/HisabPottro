import { FolderTree, Plus, ReceiptText } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSearchInput,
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
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useTranslation } from '@/lib/i18n';
import type { DashboardDatePreset } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { ExpenseCategorySheet } from '../components/ExpenseCategorySheet';
import { ExpenseDetailSheet } from '../components/ExpenseDetailSheet';
import { ExpenseFormSheet } from '../components/ExpenseFormSheet';
import { useExpensesOverviewQuery } from '../hooks/useExpenses';
import type { ExpenseItem } from '../types/expense.types';

export function ExpensesScreen() {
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

  const [preset, setPreset] = useState<DashboardDatePreset>('month');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(
    null
  );
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [detailExpense, setDetailExpense] = useState<ExpenseItem | null>(null);

  const query = useExpensesOverviewQuery({
    preset,
    categoryId: categoryId === 'all' ? null : categoryId,
    search: debouncedSearch,
  });

  const data = query.data;

  const categoryFilterOptions = useMemo(
    () => [
      { id: 'all', label: bi('সব খাত', 'All Categories') },
      ...(data?.categories ?? []).map((cat) => ({
        id: cat.id,
        label: cat.name,
      })),
    ],
    [bi, data?.categories]
  );

  const maxCatTotal = useMemo(
    () =>
      Math.max(
        1,
        ...(data?.categories ?? []).map((cat) => cat.totalAmountPaisa)
      ),
    [data?.categories]
  );

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('খরচ ব্যবস্থাপনা', 'Expenses')}
          subtitle={bi(
            'দোকানের দৈনিক, মাসিক ও খাতভিত্তিক ব্যয়',
            'Daily, monthly & category-wise store expenses'
          )}
          showBack
          rightAction={
            <View style={[styles.headerActions, { gap: spacing.xs }]}>
              <AppIconButton
                accessibilityLabel={bi('খরচের খাত', 'Expense Categories')}
                variant="surface"
                onPress={() => setCategorySheetOpen(true)}
                icon={
                  <FolderTree
                    size={17}
                    strokeWidth={1.5}
                    color={colors.textPrimary}
                  />
                }
              />
              <AppButton
                label={bi('নতুন খরচ', 'Add Expense')}
                size="sm"
                leftIcon={
                  <Plus
                    size={15}
                    strokeWidth={2}
                    color={colors.primaryActionText}
                  />
                }
                onPress={() => {
                  setEditingExpense(null);
                  setFormOpen(true);
                }}
              />
            </View>
          }
        />
      }
    >
      <AppSegmentedTabs<DashboardDatePreset>
        options={periodTabs}
        selectedId={preset}
        onSelect={setPreset}
      />

      <View style={[styles.kpiRow, { gap: spacing.sm }]}>
        <AppStatCard
          label={bi('মোট খরচ', 'Total Expense')}
          amountPaisa={data?.totalAmountPaisa ?? 0}
          valueColor="negative"
          comparisonText={bi(
            `${digits(data?.expenseCount ?? 0)}টি ভাউচার`,
            `${digits(data?.expenseCount ?? 0)} vouchers`
          )}
          style={styles.halfCol}
        />
        <AppStatCard
          label={bi('শীর্ষ ব্যয়ের খাত', 'Top Category')}
          amountPaisa={data?.topCategoryAmountPaisa ?? 0}
          comparisonText={
            data?.topCategoryName ?? bi('কোনো ব্যয় নেই', 'No expenses')
          }
          comparisonTone="warning"
          style={styles.halfCol}
        />
      </View>

      {data && data.categories.some((c) => c.totalAmountPaisa > 0) ? (
        <AppCard padding="md">
          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi('খাতভিত্তিক খরচের তুলনা', 'Category Breakdown')}
              actionLabel={bi('খাত পরিচালনা', 'Manage')}
              onActionPress={() => setCategorySheetOpen(true)}
            />
            {data.categories
              .filter((c) => c.totalAmountPaisa > 0)
              .slice(0, 5)
              .map((cat) => {
                const ratio = Math.max(
                  0.06,
                  cat.totalAmountPaisa / maxCatTotal
                );
                return (
                  <View key={cat.id} style={{ gap: 4 }}>
                    <View style={styles.catLabelRow}>
                      <AppText variant="caption" color="secondary">
                        {cat.name}
                      </AppText>
                      <CurrencyText
                        paisa={cat.totalAmountPaisa}
                        variant="caption"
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
                            width: `${Math.round(ratio * 100)}%`,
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
      ) : null}

      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder={bi(
          'খরচের বিবরণ, খাত বা নোট খুঁজুন',
          'Search expense title, category or note'
        )}
      />

      <FilterBar<string>
        options={categoryFilterOptions}
        selectedId={categoryId}
        onSelect={setCategoryId}
      />

      {query.isLoading ? (
        <LoadingState
          label={bi('খরচের তালিকা লোড হচ্ছে', 'Loading expenses')}
        />
      ) : query.isError ? (
        <ErrorState
          title={bi(
            'খরচের হিসাব লোড করা যায়নি',
            'Could not load expenses'
          )}
          onRetry={() => void query.refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={
            <ReceiptText size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title={bi('এই সময়ে কোনো খরচ নেই', 'No expenses in this period')}
          description={bi(
            'নতুন খরচ যোগ করলে খাত অনুযায়ী হিসাব এখানে দেখা যাবে।',
            'Add a new expense to track spending by category.'
          )}
          actionLabel={bi('নতুন খরচ যোগ করুন', 'Add Expense')}
          onAction={() => {
            setEditingExpense(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi(
              `খরচের ইতিহাস (${digits(data.items.length)})`,
              `Expense History (${digits(data.items.length)})`
            )}
          />
          <AppCard padding="none">
            {data.items.map((item, idx) => (
              <React.Fragment key={item.id}>
                <ListItem
                  title={item.title}
                  subtitle={`${item.categoryName} · ${formatDateTimeBn(item.spentAt, locale)}`}
                  rightContent={
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <CurrencyText
                        paisa={item.amountPaisa}
                        weight="semibold"
                        color="negative"
                      />
                      <AppBadge
                        label={getPaymentMethodLabel(item.paymentMethod, locale)}
                        tone="neutral"
                      />
                    </View>
                  }
                  showChevron
                  onPress={() => setDetailExpense(item)}
                />
                {idx < data.items.length - 1 ? <AppDivider /> : null}
              </React.Fragment>
            ))}
          </AppCard>
        </View>
      )}

      <ExpenseFormSheet
        visible={formOpen}
        existingExpense={editingExpense}
        onClose={() => {
          setFormOpen(false);
          setEditingExpense(null);
        }}
      />

      <ExpenseCategorySheet
        visible={categorySheetOpen}
        onClose={() => setCategorySheetOpen(false)}
      />

      <ExpenseDetailSheet
        visible={detailExpense !== null}
        expense={detailExpense}
        onEdit={(item) => {
          setEditingExpense(item);
          setFormOpen(true);
        }}
        onClose={() => setDetailExpense(null)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
  },
  halfCol: {
    flex: 1,
  },
  catLabelRow: {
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
