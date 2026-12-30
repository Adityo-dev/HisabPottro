import { useLocalSearchParams } from 'expo-router';
import { Banknote, MapPin, Pencil, Phone, Wallet } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSegmentedTabs,
  AppStatCard,
  AppText,
  CurrencyText,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components';
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/app';
import { useAppTheme } from '@/lib/theme';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';

import { CustomerFormSheet } from '../components/CustomerFormSheet';
import { DueCollectionSheet } from '../components/DueCollectionSheet';
import { useCustomerDetailQuery } from '../hooks/useCustomers';

const DETAIL_TABS = [
  { id: 'ledger', label: 'পূর্ণ লেজার' },
  { id: 'payments', label: 'পেমেন্ট ইতিহাস' },
] as const;

const LEDGER_LABELS: Record<LedgerEntryType, string> = {
  SALE_CHARGE: 'বিক্রি বিল',
  SALE_PAYMENT: 'নগদ জমা',
  SALE_RETURN_CREDIT: 'বিক্রি রিটার্ন',
  PURCHASE_BILL: 'ক্রয় বিল',
  PURCHASE_PAYMENT: 'ক্রয় পরিশোধ',
  PURCHASE_RETURN_DEBIT: 'ক্রয় রিটার্ন',
  DUE_COLLECTION: 'বাকি আদায়',
  SUPPLIER_PAYMENT: 'সাপ্লায়ার পরিশোধ',
  OPENING_BALANCE: 'পূর্বের জের',
};

export function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing } = useAppTheme();

  const detailQuery = useCustomerDetailQuery(id ?? '');
  const [tab, setTab] = useState<'ledger' | 'payments'>('ledger');
  const [editOpen, setEditOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);

  const customer = detailQuery.data;

  return (
    <AppScreen
      header={
        <AppHeader
          title={customer?.name ?? 'কাস্টমার খাতা'}
          subtitle="ব্যক্তিগত লেজার ও বাকি হিসাব"
          showBack
          rightAction={
            customer ? (
              <AppIconButton
                accessibilityLabel="কাস্টমার সম্পাদনা"
                variant="surface"
                onPress={() => setEditOpen(true)}
                icon={
                  <Pencil
                    size={17}
                    strokeWidth={1.5}
                    color={colors.textPrimary}
                  />
                }
              />
            ) : undefined
          }
        />
      }
    >
      {detailQuery.isLoading ? (
        <LoadingState label="কাস্টমারের হিসাব লোড হচ্ছে" />
      ) : detailQuery.isError || !customer ? (
        <ErrorState
          title="কাস্টমারের তথ্য পাওয়া যায়নি"
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.infoRow}>
                <Phone size={16} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="body" color="secondary">
                  {toBengaliDigits(customer.phone)}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <MapPin size={16} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="secondary" color="secondary">
                  {customer.address}
                </AppText>
              </View>
              {customer.notes ? (
                <AppText variant="caption" color="muted">
                  নোট: {customer.notes}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label="মোট ক্রয়"
              amountPaisa={customer.totalPurchasePaisa}
              style={styles.kpiHalf}
            />
            <AppStatCard
              label="বর্তমান বাকি"
              amountPaisa={Math.max(0, customer.currentDuePaisa)}
              valueColor={customer.currentDuePaisa > 0 ? 'negative' : 'positive'}
              style={styles.kpiHalf}
            />
          </View>

          <View
            style={[
              styles.paidBanner,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
              },
            ]}
          >
            <AppText variant="secondary" color="secondary">
              মোট পরিশোধিত (জমা)
            </AppText>
            <CurrencyText
              paisa={customer.totalPaidPaisa}
              weight="semibold"
              color="positive"
            />
          </View>

          <AppButton
            label="বাকি আদায় করুন"
            leftIcon={
              <Wallet
                size={17}
                strokeWidth={1.6}
                color={colors.primaryActionText}
              />
            }
            onPress={() => setCollectOpen(true)}
            fullWidth
          />

          <AppSegmentedTabs
            options={DETAIL_TABS}
            selectedId={tab}
            onSelect={setTab}
          />

          {tab === 'ledger' ? (
            customer.ledgerEntries.length === 0 ? (
              <EmptyState
                title="কোনো লেজার এন্ট্রি নেই"
                description="এই কাস্টমারের কোনো বাকি বা লেনদেনের রেকর্ড নেই।"
              />
            ) : (
              <AppCard padding="none">
                {customer.ledgerEntries.map((entry, idx) => {
                  const isCharge = entry.debitPaisa > 0;
                  return (
                    <React.Fragment key={entry.id}>
                      <View
                        style={[
                          styles.entryRow,
                          {
                            paddingHorizontal: spacing.lg,
                            paddingVertical: spacing.md,
                            gap: spacing.xs,
                          },
                        ]}
                      >
                        <View style={styles.entryTop}>
                          <View style={{ flex: 1, gap: 2 }}>
                            <AppText variant="body" weight="medium">
                              {LEDGER_LABELS[entry.entryType]}
                            </AppText>
                            <AppText variant="caption" color="muted">
                              {formatDateTimeBn(entry.entryDate)}
                            </AppText>
                          </View>
                          <View style={{ alignItems: 'flex-end', gap: 2 }}>
                            <CurrencyText
                              paisa={
                                isCharge ? entry.debitPaisa : entry.creditPaisa
                              }
                              weight="semibold"
                              color={isCharge ? 'negative' : 'positive'}
                            />
                            <AppText variant="caption" color="muted">
                              জের:{' '}
                              <CurrencyText
                                paisa={entry.runningBalancePaisa}
                                variant="caption"
                                color="secondary"
                              />
                            </AppText>
                          </View>
                        </View>
                        {entry.note ? (
                          <AppText variant="caption" color="secondary">
                            {entry.note}
                          </AppText>
                        ) : null}
                      </View>
                      {idx < customer.ledgerEntries.length - 1 ? (
                        <AppDivider />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </AppCard>
            )
          ) : customer.paymentHistory.length === 0 ? (
            <EmptyState
              icon={
                <Banknote size={20} strokeWidth={1.5} color={colors.textMuted} />
              }
              title="কোনো পেমেন্ট ইতিহাস নেই"
              description="আদায়কৃত টাকার বিস্তারিত এখানে দেখা যাবে।"
            />
          ) : (
            <AppCard padding="none">
              {customer.paymentHistory.map((pay, idx) => (
                <React.Fragment key={pay.id}>
                  <View
                    style={[
                      styles.entryRow,
                      {
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.md,
                        gap: spacing.xs,
                      },
                    ]}
                  >
                    <View style={styles.entryTop}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.methodRow}>
                          <AppBadge
                            label={
                              PAYMENT_METHOD_LABELS[pay.method] ?? pay.method
                            }
                            tone="positive"
                          />
                        </View>
                        <AppText variant="caption" color="muted">
                          {formatDateTimeBn(pay.paidAt)}
                        </AppText>
                      </View>
                      <CurrencyText
                        paisa={pay.amountPaisa}
                        weight="semibold"
                        color="positive"
                      />
                    </View>
                    {pay.note ? (
                      <AppText variant="caption" color="secondary">
                        {pay.note}
                      </AppText>
                    ) : null}
                  </View>
                  {idx < customer.paymentHistory.length - 1 ? (
                    <AppDivider />
                  ) : null}
                </React.Fragment>
              ))}
            </AppCard>
          )}
        </View>
      )}

      <CustomerFormSheet
        visible={editOpen}
        existingCustomer={customer ?? null}
        onClose={() => setEditOpen(false)}
      />

      <DueCollectionSheet
        visible={collectOpen}
        customer={customer ?? null}
        onClose={() => setCollectOpen(false)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kpiRow: {
    flexDirection: 'row',
  },
  kpiHalf: {
    flex: 1,
  },
  paidBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  entryRow: {
    flexDirection: 'column',
  },
  entryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
