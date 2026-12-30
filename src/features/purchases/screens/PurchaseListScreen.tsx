import { useRouter } from 'expo-router';
import { Plus, ShoppingBag } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  FilterBar,
  LoadingState,
} from '@/components';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import { usePurchasesHistoryQuery } from '../hooks/usePurchases';

const FILTER_OPTIONS = [
  { id: 'all', label: 'সকল' },
  { id: 'paid', label: 'পরিশোধিত' },
  { id: 'partial', label: 'আংশিক' },
  { id: 'due', label: 'বকেয়া দেনা' },
  { id: 'returned', label: 'রিটার্ন' },
] as const;

export function PurchaseListScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [filter, setFilter] = useState<string>('all');

  const purchasesQuery = usePurchasesHistoryQuery({
    search: debouncedSearch,
    filter,
  });

  const purchases = purchasesQuery.data ?? [];

  return (
    <AppScreen
      header={
        <AppHeader
          title="ক্রয় ব্যবস্থাপনা"
          subtitle="মালামাল ক্রয় চালান ও সাপ্লায়ার হিসাব"
          showBack
          rightAction={
            <AppButton
              label="নতুন ক্রয়"
              size="sm"
              leftIcon={
                <Plus
                  size={15}
                  strokeWidth={2}
                  color={colors.primaryActionText}
                />
              }
              onPress={() => router.push(ROUTES.purchases.new)}
            />
          }
        />
      }
    >
      <AppSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="চালান নম্বর বা সাপ্লায়ারের নাম খুঁজুন"
      />

      <FilterBar<string>
        options={FILTER_OPTIONS}
        selectedId={filter}
        onSelect={setFilter}
      />

      {purchasesQuery.isLoading ? (
        <LoadingState label="ক্রয় তালিকা লোড হচ্ছে" />
      ) : purchasesQuery.isError ? (
        <ErrorState
          title="ক্রয় তালিকা লোড করা যায়নি"
          onRetry={() => void purchasesQuery.refetch()}
        />
      ) : purchases.length === 0 ? (
        <EmptyState
          icon={
            <ShoppingBag size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title="কোনো ক্রয় চালান পাওয়া যায়নি"
          description="নতুন মালামাল ক্রয় যোগ করলে এখানে দেখা যাবে।"
          actionLabel="নতুন ক্রয় করুন"
          onAction={() => router.push(ROUTES.purchases.new)}
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          {purchases.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              onPress={() => router.push(ROUTES.purchases.detail(item.id))}
              style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
            >
              <AppCard padding="md">
                <View style={{ gap: spacing.xs }}>
                  <View style={styles.topRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText variant="body" weight="semibold">
                        {item.invoiceNo} · {item.companyName}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {item.supplierName} ·{' '}
                        {formatDateTimeBn(item.purchasedAt)} ·{' '}
                        {toBengaliDigits(item.itemCount)}টি পণ্য
                      </AppText>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <CurrencyText
                        paisa={item.grandTotalPaisa}
                        weight="semibold"
                      />
                      <AppBadge
                        label={
                          item.status === 'returned'
                            ? 'রিটার্ন'
                            : item.paymentStatus === 'paid'
                              ? 'পরিশোধিত'
                              : item.paymentStatus === 'partial'
                                ? 'আংশিক'
                                : 'বকেয়া'
                        }
                        tone={
                          item.status === 'returned'
                            ? 'neutral'
                            : item.paymentStatus === 'paid'
                              ? 'positive'
                              : item.paymentStatus === 'partial'
                                ? 'warning'
                                : 'negative'
                        }
                      />
                    </View>
                  </View>

                  {item.payablePaisa > 0 ? (
                    <AppText variant="caption" color="warning">
                      বকেয়া দেনা:{' '}
                      <CurrencyText
                        paisa={item.payablePaisa}
                        variant="caption"
                        color="warning"
                        weight="medium"
                      />
                    </AppText>
                  ) : null}
                </View>
              </AppCard>
            </Pressable>
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
});
