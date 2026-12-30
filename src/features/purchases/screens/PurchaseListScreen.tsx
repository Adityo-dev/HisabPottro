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
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { usePurchasesHistoryQuery } from '../hooks/usePurchases';

export function PurchaseListScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const { bi, locale, digits } = useTranslation();

  const filterOptions = [
    { id: 'all', label: bi('সকল', 'All') },
    { id: 'paid', label: bi('পরিশোধিত', 'Paid') },
    { id: 'partial', label: bi('আংশিক', 'Partial') },
    { id: 'due', label: bi('বকেয়া দেনা', 'Payable') },
    { id: 'returned', label: bi('রিটার্ন', 'Returned') },
  ] as const;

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
          title={bi('ক্রয় ব্যবস্থাপনা', 'Purchase Management')}
          subtitle={bi('মালামাল ক্রয় চালান ও সাপ্লায়ার হিসাব', 'Purchase bills & supplier payables')}
          showBack
          rightAction={
            <AppButton
              label={bi('নতুন ক্রয়', 'New Purchase')}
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
        placeholder={bi('চালান নম্বর বা সাপ্লায়ারের নাম খুঁজুন', 'Search invoice or supplier')}
      />

      <FilterBar<string>
        options={filterOptions}
        selectedId={filter}
        onSelect={setFilter}
      />

      {purchasesQuery.isLoading ? (
        <LoadingState label={bi('ক্রয় তালিকা লোড হচ্ছে', 'Loading purchases...')} />
      ) : purchasesQuery.isError ? (
        <ErrorState
          title={bi('ক্রয় তালিকা লোড করা যায়নি', 'Failed to load purchases')}
          onRetry={() => void purchasesQuery.refetch()}
        />
      ) : purchases.length === 0 ? (
        <EmptyState
          icon={
            <ShoppingBag size={20} strokeWidth={1.5} color={colors.textMuted} />
          }
          title={bi('কোনো ক্রয় চালান পাওয়া যায়নি', 'No purchase bills found')}
          description={bi('নতুন মালামাল ক্রয় যোগ করলে এখানে দেখা যাবে।', 'New purchases will appear here.')}
          actionLabel={bi('নতুন ক্রয় করুন', 'New Purchase')}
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
                        {formatDateTimeBn(item.purchasedAt, locale)} ·{' '}
                        {bi(`${digits(item.itemCount)}টি পণ্য`, `${digits(item.itemCount)} items`)}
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
                            ? bi('রিটার্ন', 'Returned')
                            : item.paymentStatus === 'paid'
                              ? bi('পরিশোধিত', 'Paid')
                              : item.paymentStatus === 'partial'
                                ? bi('আংশিক', 'Partial')
                                : bi('বকেয়া', 'Payable')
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
                      {bi('বকেয়া দেনা: ', 'Payable: ')}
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
