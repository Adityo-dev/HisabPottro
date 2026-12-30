import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react-native';
import React, { useState } from 'react';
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
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import { usePaymentsOverviewQuery } from '../hooks/usePayments';
import type { PaymentRecordItem } from '../types/payment.types';

const DIRECTION_FILTERS = [
  { id: 'all', label: 'সকল' },
  { id: 'in', label: 'প্রাপ্ত (IN)' },
  { id: 'out', label: 'প্রদান (OUT)' },
] as const;

const REFERENCE_LABELS: Record<string, string> = {
  sale: 'বিক্রি বিল',
  purchase: 'ক্রয় বিল',
  due_collection: 'বাকি আদায়',
  supplier_payment: 'সাপ্লায়ার পরিশোধ',
  sale_return: 'বিক্রি রিটার্ন ফেরত',
  purchase_return: 'ক্রয় রিটার্ন প্রাপ্তি',
};

export function PaymentsScreen() {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();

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
          title="পেমেন্ট ও অ্যাকাউন্ট"
          subtitle="নগদ, বিকাশ, নগদ, রকেট, ব্যাংক ও কার্ড হিসাব"
          showBack
        />
      }
    >
      <View style={[styles.kpiRow, { gap: spacing.sm }]}>
        <AppStatCard
          label="মোট প্রাপ্ত"
          amountPaisa={data?.totalInPaisa ?? 0}
          valueColor="positive"
          style={styles.halfCol}
        />
        <AppStatCard
          label="মোট প্রদান"
          amountPaisa={data?.totalOutPaisa ?? 0}
          valueColor="warning"
          style={styles.halfCol}
        />
      </View>

      {data ? (
        <View style={{ gap: spacing.xs }}>
          <AppSectionHeader
            title="মাধ্যম অনুযায়ী ব্যালেন্স"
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
                    weight="medium"
                    style={{
                      color: active
                        ? colors.primaryActionText
                        : colors.textSecondary,
                    }}
                  >
                    {acc.label} ({toBengaliDigits(acc.txCount)})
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
        placeholder="কাস্টমার, সাপ্লায়ার, মাধ্যম বা নোট খুঁজুন"
      />

      <FilterBar<'all' | 'in' | 'out'>
        options={DIRECTION_FILTERS}
        selectedId={direction}
        onSelect={setDirection}
      />

      {query.isLoading ? (
        <LoadingState label="পেমেন্ট তালিকা লোড হচ্ছে" />
      ) : query.isError ? (
        <ErrorState
          title="পেমেন্ট তথ্য লোড করা যায়নি"
          onRetry={() => void query.refetch()}
        />
      ) : !data || data.records.length === 0 ? (
        <EmptyState
          icon={<Wallet size={20} strokeWidth={1.5} color={colors.textMuted} />}
          title="কোনো পেমেন্ট রেকর্ড নেই"
          description="বিক্রি, ক্রয় বা বাকি আদায়ের সাথে সাথে এখানে তালিকা তৈরি হবে।"
        />
      ) : (
        <View style={{ gap: spacing.sm }}>
          <AppSectionHeader
            title={`পেমেন্ট লেনদেন (${toBengaliDigits(data.records.length)})`}
          />
          <AppCard padding="none">
            {data.records.map((item, idx) => {
              const isIn = item.direction === 'in';
              const refLabel =
                REFERENCE_LABELS[item.referenceType] ?? item.referenceType;
              const titleText = item.partyName
                ? `${refLabel} · ${item.partyName}`
                : refLabel;

              return (
                <React.Fragment key={item.id}>
                  <ListItem
                    title={titleText}
                    subtitle={`${formatDateTimeBn(item.paidAt)}${item.note ? ` · ${item.note}` : ''}`}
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
                          label={PAYMENT_METHOD_LABELS[item.method] ?? item.method}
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
