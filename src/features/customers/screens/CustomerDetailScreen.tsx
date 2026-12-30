import { useLocalSearchParams } from 'expo-router';
import { MapPin, Pencil, Phone, Plus, Wallet } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSectionHeader,
  AppText,
  CurrencyText,
  ErrorState,
  LedgerTimelineCard,
  LoadingState,
  type LedgerTimelineRowData,
} from '@/components';
import { PAYMENT_METHOD_LABELS } from '@/lib/constants/app';
import { useAppTheme } from '@/lib/theme';
import type { LedgerEntryType } from '@/lib/types/common.types';
import { toBengaliDigits } from '@/lib/utils/digits';

import { CustomerFormSheet } from '../components/CustomerFormSheet';
import {
  DueCollectionSheet,
  type CustomerKhataActionMode,
} from '../components/DueCollectionSheet';
import { useCustomerDetailQuery } from '../hooks/useCustomers';

const LEDGER_LABELS: Record<LedgerEntryType, string> = {
  SALE_CHARGE: 'বিক্রি বিল',
  SALE_PAYMENT: 'নগদ জমা',
  SALE_RETURN_CREDIT: 'বিক্রি রিটার্ন',
  KHATA_DUE: 'খাতায় নতুন বাকি',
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
  const [editOpen, setEditOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<CustomerKhataActionMode | null>(
    null
  );

  const customer = detailQuery.data;

  const timelineEntries = useMemo<readonly LedgerTimelineRowData[]>(() => {
    if (!customer) return [];
    return customer.ledgerEntries.map((entry) => {
      const isCharge = entry.debitPaisa > 0;
      const methodLabel = entry.paymentMethod
        ? PAYMENT_METHOD_LABELS[entry.paymentMethod]
        : null;
      const badgeLabel = methodLabel ?? entry.invoiceNo ?? null;

      return {
        id: entry.id,
        direction: isCharge ? 'increase' : 'decrease',
        title: LEDGER_LABELS[entry.entryType],
        badgeLabel,
        timestamp: entry.entryDate,
        note: entry.note,
        amountPaisa: isCharge ? entry.debitPaisa : entry.creditPaisa,
        runningBalancePaisa: entry.runningBalancePaisa,
        increaseLabel: 'বাকি নিল',
        decreaseLabel: 'জমা দিল',
        runningLabel: 'জের',
        increaseTone: 'negative',
      };
    });
  }, [customer]);

  const totalDebitPaisa = useMemo(() => {
    if (!customer) return 0;
    if (customer.totalDebitPaisa !== undefined) return customer.totalDebitPaisa;
    return customer.ledgerEntries.reduce((sum, e) => sum + e.debitPaisa, 0);
  }, [customer]);

  return (
    <AppScreen
      header={
        <AppHeader
          title={customer?.name ?? 'কাস্টমার খাতা'}
          subtitle="একই তালিকায় বাকি নেওয়া ও শোধের পূর্ণ হিসাব"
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
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.xs }}>
              <View style={styles.infoRow}>
                <Phone size={15} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="secondary" color="secondary" tabular>
                  {toBengaliDigits(customer.phone)}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <MapPin size={15} strokeWidth={1.5} color={colors.textMuted} />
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

          <AppCard padding="md">
            <View style={{ gap: spacing.md }}>
              <View style={styles.balanceHeader}>
                <View style={{ gap: 2 }}>
                  <AppText variant="caption" color="muted">
                    বর্তমান নিট বাকি
                  </AppText>
                  <CurrencyText
                    paisa={Math.max(0, customer.currentDuePaisa)}
                    variant="figure"
                    weight="semibold"
                    color={customer.currentDuePaisa > 0 ? 'negative' : 'positive'}
                  />
                </View>
                <AppBadge
                  label={
                    customer.currentDuePaisa > 0 ? 'বাকি পাওনা' : 'পরিশোধিত'
                  }
                  tone={customer.currentDuePaisa > 0 ? 'negative' : 'positive'}
                />
              </View>

              <View
                style={[
                  styles.splitTotals,
                  {
                    backgroundColor: colors.surfaceRaised,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    padding: spacing.sm,
                  },
                ]}
              >
                <View style={styles.splitCol}>
                  <AppText variant="caption" color="muted">
                    মোট বাকি নিল (+)
                  </AppText>
                  <CurrencyText
                    paisa={totalDebitPaisa}
                    variant="secondary"
                    weight="semibold"
                    color="negative"
                  />
                </View>
                <View
                  style={[
                    styles.verticalDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View style={[styles.splitCol, { alignItems: 'flex-end' }]}>
                  <AppText variant="caption" color="muted">
                    মোট জমা দিল (-)
                  </AppText>
                  <CurrencyText
                    paisa={customer.totalPaidPaisa}
                    variant="secondary"
                    weight="semibold"
                    color="positive"
                  />
                </View>
              </View>
            </View>
          </AppCard>

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <AppButton
              label="বাকি দিলাম (+)"
              variant="secondary"
              leftIcon={
                <Plus size={16} strokeWidth={1.6} color={colors.textPrimary} />
              }
              onPress={() => setSheetMode('give_due')}
              style={styles.halfBtn}
            />
            <AppButton
              label="বাকি আদায় (-)"
              leftIcon={
                <Wallet
                  size={16}
                  strokeWidth={1.6}
                  color={colors.primaryActionText}
                />
              }
              onPress={() => setSheetMode('collect')}
              style={styles.halfBtn}
            />
          </View>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title="সম্পূর্ণ লেনদেনের খাতা"
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  মোট {toBengaliDigits(timelineEntries.length)} টি এন্ট্রি
                </AppText>
              }
            />

            <LedgerTimelineCard
              entries={timelineEntries}
              emptyTitle="কোনো লেনদেনের রেকর্ড নেই"
              emptyDescription="নতুন বাকি দিলে বা টাকা জমা নিলে প্রতিটি হিসাব ধারাবাহিকভাবে এখানে দেখা যাবে।"
            />
          </View>
        </View>
      )}

      <CustomerFormSheet
        visible={editOpen}
        existingCustomer={customer ?? null}
        onClose={() => setEditOpen(false)}
      />

      <DueCollectionSheet
        visible={sheetMode !== null}
        customer={customer ?? null}
        initialMode={sheetMode ?? 'collect'}
        onClose={() => setSheetMode(null)}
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
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  splitTotals: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 12,
  },
  splitCol: {
    flex: 1,
    gap: 2,
  },
  verticalDivider: {
    width: 1,
    alignSelf: 'stretch',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
