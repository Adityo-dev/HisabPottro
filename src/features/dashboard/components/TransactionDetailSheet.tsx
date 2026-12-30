import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppText,
  CurrencyText,
} from '@/components';
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import type { RecentTransactionItem } from '../types/dashboard.types';

export interface TransactionDetailSheetProps {
  readonly transaction: RecentTransactionItem | null;
  readonly onClose: () => void;
}

export function TransactionDetailSheet({
  transaction,
  onClose,
}: TransactionDetailSheetProps) {
  const { spacing } = useAppTheme();
  const { bi, locale, t } = useTranslation();

  if (!transaction) {
    return null;
  }

  const kindLabels = {
    sale: bi('বিক্রয় চালান', 'Sales Invoice'),
    purchase: bi('ক্রয় চালান', 'Purchase Bill'),
    expense: bi('দোকানের খরচ', 'Shop Expense'),
    payment: bi('পেমেন্ট', 'Payment'),
  } as const;

  const statusLabels = {
    paid: { label: bi('পরিশোধিত', 'Paid'), tone: 'positive' as const },
    partial: { label: bi('আংশিক বাকি', 'Partial'), tone: 'warning' as const },
    due: { label: bi('সম্পূর্ণ বাকি', 'Due'), tone: 'negative' as const },
  };

  const statusMeta = transaction.paymentStatus
    ? statusLabels[transaction.paymentStatus]
    : null;

  return (
    <AppBottomSheet
      visible={Boolean(transaction)}
      onClose={onClose}
      title={kindLabels[transaction.kind]}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppCard variant="raised" padding="md">
          <View style={{ gap: spacing.sm }}>
            <AppText variant="subhead" weight="semibold">
              {transaction.title}
            </AppText>
            <View style={styles.rowBetween}>
              <AppText variant="secondary" color="secondary">
                {bi('মোট পরিমাণ', 'Total Amount')}
              </AppText>
              <CurrencyText
                paisa={transaction.amountPaisa}
                variant="title"
                color={transaction.isInflow ? 'positive' : 'negative'}
              />
            </View>
          </View>
        </AppCard>

        <AppCard padding="md">
          <View style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="secondary" color="muted">
                {bi('বিবরণ', 'Description')}
              </AppText>
              <AppText variant="secondary" weight="medium">
                {transaction.subtitle}
              </AppText>
            </View>
            <View style={styles.rowBetween}>
              <AppText variant="secondary" color="muted">
                {bi('তারিখ ও সময়', 'Date & Time')}
              </AppText>
              <AppText variant="secondary" weight="medium">
                {formatDateTimeBn(transaction.occurredAt, locale)}
              </AppText>
            </View>
            {transaction.paymentMethod ? (
              <View style={styles.rowBetween}>
                <AppText variant="secondary" color="muted">
                  {bi('মাধ্যম', 'Method')}
                </AppText>
                <AppText variant="secondary" weight="medium">
                  {getPaymentMethodLabel(transaction.paymentMethod, locale)}
                </AppText>
              </View>
            ) : null}
            {statusMeta ? (
              <View style={styles.rowBetween}>
                <AppText variant="secondary" color="muted">
                  {bi('পেমেন্ট অবস্থা', 'Payment Status')}
                </AppText>
                <AppBadge label={statusMeta.label} tone={statusMeta.tone} />
              </View>
            ) : null}
          </View>
        </AppCard>

        <AppButton
          label={t('common.close')}
          variant="secondary"
          onPress={onClose}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
