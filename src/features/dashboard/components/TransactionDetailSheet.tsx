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
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/app';
import { useAppTheme } from '@/lib/theme';
import { formatDateTimeBn } from '@/lib/utils/date';

import type { RecentTransactionItem } from '../types/dashboard.types';

export interface TransactionDetailSheetProps {
  readonly transaction: RecentTransactionItem | null;
  readonly onClose: () => void;
}

const KIND_LABELS = {
  sale: 'বিক্রয় চালান',
  purchase: 'ক্রয় চালান',
  expense: 'দোকানের খরচ',
  payment: 'পেমেন্ট',
} as const;

const STATUS_LABELS = {
  paid: { label: 'পরিশোধিত', tone: 'positive' },
  partial: { label: 'আংশিক বাকি', tone: 'warning' },
  due: { label: 'সম্পূর্ণ বাকি', tone: 'negative' },
} as const;

export function TransactionDetailSheet({
  transaction,
  onClose,
}: TransactionDetailSheetProps) {
  const { spacing } = useAppTheme();

  if (!transaction) {
    return null;
  }

  const statusMeta = transaction.paymentStatus
    ? STATUS_LABELS[transaction.paymentStatus]
    : null;

  return (
    <AppBottomSheet
      visible={Boolean(transaction)}
      onClose={onClose}
      title={KIND_LABELS[transaction.kind]}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppCard variant="raised" padding="md">
          <View style={{ gap: spacing.sm }}>
            <AppText variant="subhead" weight="semibold">
              {transaction.title}
            </AppText>
            <View style={styles.rowBetween}>
              <AppText variant="secondary" color="secondary">
                মোট পরিমাণ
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
                বিবরণ
              </AppText>
              <AppText variant="secondary" weight="medium">
                {transaction.subtitle}
              </AppText>
            </View>
            <View style={styles.rowBetween}>
              <AppText variant="secondary" color="muted">
                তারিখ ও সময়
              </AppText>
              <AppText variant="secondary" weight="medium">
                {formatDateTimeBn(transaction.occurredAt)}
              </AppText>
            </View>
            {transaction.paymentMethod ? (
              <View style={styles.rowBetween}>
                <AppText variant="secondary" color="muted">
                  মাধ্যম
                </AppText>
                <AppText variant="secondary" weight="medium">
                  {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                </AppText>
              </View>
            ) : null}
            {statusMeta ? (
              <View style={styles.rowBetween}>
                <AppText variant="secondary" color="muted">
                  পেমেন্ট অবস্থা
                </AppText>
                <AppBadge label={statusMeta.label} tone={statusMeta.tone} />
              </View>
            ) : null}
          </View>
        </AppCard>

        <AppButton label="বন্ধ করুন" variant="secondary" onPress={onClose} fullWidth />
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
