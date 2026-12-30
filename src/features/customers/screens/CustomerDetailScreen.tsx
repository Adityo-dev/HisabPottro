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
import { getPaymentMethodLabel } from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useAppTheme } from '@/lib/theme';

import { CustomerFormSheet } from '../components/CustomerFormSheet';
import {
  DueCollectionSheet,
  type CustomerKhataActionMode,
} from '../components/DueCollectionSheet';
import { useCustomerDetailQuery } from '../hooks/useCustomers';

export function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing } = useAppTheme();
  const { bi, t, locale, digits } = useTranslation();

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
        ? getPaymentMethodLabel(entry.paymentMethod, locale)
        : null;
      const badgeLabel = methodLabel ?? entry.invoiceNo ?? null;

      return {
        id: entry.id,
        direction: isCharge ? 'increase' : 'decrease',
        title: t(`ledger.${entry.entryType}`),
        badgeLabel,
        timestamp: entry.entryDate,
        note: entry.note,
        amountPaisa: isCharge ? entry.debitPaisa : entry.creditPaisa,
        runningBalancePaisa: entry.runningBalancePaisa,
        increaseLabel: bi('বাকি নিল', 'Due Added'),
        decreaseLabel: bi('জমা দিল', 'Paid'),
        runningLabel: bi('জের', 'Bal'),
        increaseTone: 'negative',
      };
    });
  }, [customer, locale, bi, t]);

  const totalDebitPaisa = useMemo(() => {
    if (!customer) return 0;
    if (customer.totalDebitPaisa !== undefined) return customer.totalDebitPaisa;
    return customer.ledgerEntries.reduce((sum, e) => sum + e.debitPaisa, 0);
  }, [customer]);

  return (
    <AppScreen
      header={
        <AppHeader
          title={customer?.name ?? bi('কাস্টমার খাতা', 'Customer Ledger')}
          subtitle={bi(
            'একই তালিকায় বাকি নেওয়া ও শোধের পূর্ণ হিসাব',
            'All dues and payments in one unified timeline'
          )}
          showBack
          rightAction={
            customer ? (
              <AppIconButton
                accessibilityLabel={bi('কাস্টমার সম্পাদনা', 'Edit Customer')}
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
        <LoadingState label={bi('কাস্টমারের হিসাব লোড হচ্ছে', 'Loading customer ledger...')} />
      ) : detailQuery.isError || !customer ? (
        <ErrorState
          title={bi('কাস্টমারের তথ্য পাওয়া যায়নি', 'Customer not found')}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.xs }}>
              <View style={styles.infoRow}>
                <Phone size={15} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="secondary" color="secondary" tabular>
                  {digits(customer.phone)}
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
                  {bi('নোট', 'Note')}: {customer.notes}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <AppCard padding="md">
            <View style={{ gap: spacing.md }}>
              <View style={styles.balanceHeader}>
                <View style={{ gap: 2 }}>
                  <AppText variant="caption" color="muted">
                    {bi('বর্তমান নিট বাকি', 'Net Outstanding Due')}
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
                    customer.currentDuePaisa > 0
                      ? bi('বাকি পাওনা', 'Due')
                      : bi('পরিশোধিত', 'Settled')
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
                    {bi('মোট বাকি নিল (+)', 'Total Given (+)')}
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
                    {bi('মোট জমা দিল (-)', 'Total Paid (-)')}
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
              label={bi('বাকি দিলাম (+)', 'Add Due (+)')}
              variant="secondary"
              leftIcon={
                <Plus size={16} strokeWidth={1.6} color={colors.textPrimary} />
              }
              onPress={() => setSheetMode('give_due')}
              style={styles.halfBtn}
            />
            <AppButton
              label={bi('বাকি আদায় (-)', 'Collect Due (-)')}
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
              title={bi('সম্পূর্ণ লেনদেনের খাতা', 'Unified Transaction Ledger')}
              rightSlot={
                <AppText variant="caption" color="muted" tabular>
                  {bi(
                    `মোট ${digits(timelineEntries.length)} টি এন্ট্রি`,
                    `${digits(timelineEntries.length)} entries`
                  )}
                </AppText>
              }
            />

            <LedgerTimelineCard
              entries={timelineEntries}
              emptyTitle={bi('কোনো লেনদেনের রেকর্ড নেই', 'No ledger entries')}
              emptyDescription={bi(
                'নতুন বাকি দিলে বা টাকা জমা নিলে প্রতিটি হিসাব ধারাবাহিকভাবে এখানে দেখা যাবে।',
                'Added dues and collected payments will appear together chronologically here.'
              )}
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
