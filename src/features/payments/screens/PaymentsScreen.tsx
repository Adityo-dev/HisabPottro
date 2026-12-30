import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppCard,
  AppDivider,
  AppHeader,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppStatCard,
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
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import { usePaymentsOverviewQuery } from '../hooks/usePayments';
import type { PaymentRecordItem } from '../types/payment.types';

export function PaymentsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();

  const directionFilters = useMemo(
    () => [
      { id: 'all' as const, label: t('common.all') },
      { id: 'in' as const, label: bi('প্রাপ্ত (IN)', 'Received (IN)') },
      { id: 'out' as const, label: bi('প্রদান (OUT)', 'Paid (OUT)') },
    ],
    [bi, t]
  );

  const referenceLabels = useMemo<Record<string, string>>(
    () => ({
      sale: bi('বিক্রি বিল', 'Sale Invoice'),
      purchase: bi('ক্রয় বিল', 'Purchase Bill'),
      due_collection: bi('বাকি আদায়', 'Due Collection'),
      supplier_payment: bi('সাপ্লায়ার পরিশোধ', 'Supplier Payment'),
      sale_return: bi('বিক্রি রিটার্ন ফেরত', 'Sale Return Refund'),
      purchase_return: bi('ক্রয় রিটার্ন প্রাপ্তি', 'Purchase Return Credit'),
    }),
    [bi]
  );

  const [direction, setDirection] = useState<'all' | 'in' | 'out'>('all');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodCode | 'all'>('all');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const query = usePaymentsOverviewQuery({
    direction,
    method: selectedMethod,
    search: debouncedSearch,
  });

  const data = query.data;

  const handleOpenRecord = (item: PaymentRecordItem) => {
    if (
      (item.referenceType === 'sale' || item.referenceType === 'sale_return') &&
      item.referenceId
    ) {
      router.push(ROUTES.sales.detail(item.referenceId));
      return;
    }
    if (
      (item.referenceType === 'purchase' ||
        item.referenceType === 'purchase_return') &&
      item.referenceId
    ) {
      router.push(ROUTES.purchases.detail(item.referenceId));
      return;
    }
    if (item.partyType === 'customer' && item.partyId) {
      router.push(ROUTES.customers.detail(item.partyId));
      return;
    }
    if (item.partyType === 'supplier' && item.partyId) {
      router.push(ROUTES.suppliers.detail(item.partyId));
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('পেমেন্ট ও অ্যাকাউন্ট', 'Payments & Accounts')}
          subtitle={bi(
            'নগদ, বিকাশ, নগদ, রকেট, ব্যাংক ও কার্ড হিসাব',
            'Cash, bKash, Nagad, Rocket, Bank & Card accounts'
          )}
          showBack
        />
      }
    >
      <View style={[styles.kpiRow, { gap: spacing.sm }]}>
        <AppStatCard
          label={bi('মোট প্রাপ্ত', 'Total Received')}
          amountPaisa={data?.totalInPaisa ?? 0}
          valueColor="positive"
          style={styles.halfCol}
        />
        <AppStatCard
          label={bi('মোট প্রদান', 'Total Paid Out')}
          amountPaisa={data?.totalOutPaisa ?? 0}
          valueColor="warning"
          style={styles.halfCol}
        />
      </View>

      {data ? (
        <View style={{ gap: spacing.xs }}>
          <AppSectionHeader
            title={bi('মাধ্যম অনুযায়ী ব্যালেন্স', 'Balance by Method')}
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
                    weight="medium"
                    style={{
                      color: active
                        ? colors.primaryActionText
                        : colors.textSecondary,
                    }}
                  >
                    {getPaymentMethodLabel(acc.method, locale)} (
                    {digits(acc.txCount)})
                  </AppText>
                  <CurrencyText
                    paisa={acc.netPaisa}
                    variant="subhead"
                    weight="semibold"
                    style={{
                      color: active
                        ? colors.primaryActionText
                        : colors.textPrimary,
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
          'কাস্টমার, সাপ্লায়ার, মাধ্যম বা নোট খুঁজুন',
          'Search customer, supplier, method or note'
        )}
      />

      <FilterBar<'all' | 'in' | 'out'>
        options={directionFilters}
        selectedId={direction}
        onSelect={setDirection}
      />

      {query.isLoading ? (
        <LoadingState
          label={bi('পেমেন্ট তালিকা লোড হচ্ছে', 'Loading payments')}
        />
      ) : query.isError ? (
        <ErrorState
          title={bi(
            'পেমেন্ট তথ্য লোড করা যায়নি',
            'Could not load payment records'
          )}
          onRetry={() => void query.refetch()}
        />
      ) : !data || data.records.length === 0 ? (
        <EmptyState
          icon={<Wallet size={20} strokeWidth={1.5} color={colors.textMuted} />}
          title={bi('কোনো পেমেন্ট রেকর্ড নেই', 'No payment records found')}
          description={bi(
            'বিক্রি, ক্রয় বা বাকি আদায়ের সাথে সাথে এখানে তালিকা তৈরি হবে।',
            'Payments from sales, purchases, and due collections will appear here.'
          )}
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={bi(
              `পেমেন্ট লেনদেন (${digits(data.records.length)})`,
              `Payment Transactions (${digits(data.records.length)})`
            )}
          />
          <AppCard padding="none">
            {data.records.map((item, idx) => {
              const isIn = item.direction === 'in';
              const refLabel =
                referenceLabels[item.referenceType] ?? item.referenceType;
              const titleText = item.partyName
                ? `${refLabel} · ${item.partyName}`
                : refLabel;

              return (
                <React.Fragment key={item.id}>
                  <ListItem
                    title={titleText}
                    subtitle={`${formatDateTimeBn(item.paidAt, locale)}${item.note ? ` · ${item.note}` : ''}`}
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
                          color={isIn ? 'positive' : 'primary'}
                        />
                        <AppBadge
                          label={getPaymentMethodLabel(item.method, locale)}
                          tone={isIn ? 'positive' : 'neutral'}
                        />
                      </View>
                    }
                    showChevron={Boolean(item.referenceId || item.partyId)}
                    onPress={() => handleOpenRecord(item)}
                  />
                  {idx < data.records.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              );
            })}
          </AppCard>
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
  accountRow: {
    flexDirection: 'row',
  },
  accountCard: {
    minWidth: 132,
    borderWidth: 1,
  },
});
