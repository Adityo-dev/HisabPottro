import { useLocalSearchParams } from 'expo-router';
import {
  Building2,
  MapPin,
  Pencil,
  Phone,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSectionHeader,
  AppStatCard,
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

import { SupplierFormSheet } from '../components/SupplierFormSheet';
import { SupplierPaymentSheet } from '../components/SupplierPaymentSheet';
import { useSupplierDetailQuery } from '../hooks/useSuppliers';

export function SupplierDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing } = useAppTheme();
  const { bi, t, locale, digits } = useTranslation();

  const detailQuery = useSupplierDetailQuery(id ?? '');
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const supplier = detailQuery.data;

  const timelineEntries = useMemo<readonly LedgerTimelineRowData[]>(() => {
    if (!supplier) return [];
    return supplier.ledgerEntries.map((entry) => {
      const isBill = entry.creditPaisa > 0;
      const methodLabel = entry.paymentMethod
        ? getPaymentMethodLabel(entry.paymentMethod, locale)
        : null;

      return {
        id: entry.id,
        direction: isBill ? 'increase' : 'decrease',
        title: t(`ledger.${entry.entryType}`),
        badgeLabel: methodLabel,
        timestamp: entry.entryDate,
        note: entry.note,
        amountPaisa: isBill ? entry.creditPaisa : entry.debitPaisa,
        runningBalancePaisa: entry.runningPayablePaisa,
        increaseLabel: bi('ক্রয়/দেনা', 'Purchase'),
        decreaseLabel: bi('পরিশোধ', 'Paid'),
        runningLabel: bi('দেনা', 'Due'),
        increaseTone: 'warning',
      };
    });
  }, [supplier, locale, bi, t]);

  return (
    <AppScreen
      header={
        <AppHeader
          title={supplier?.companyName ?? bi('সাপ্লায়ার খাতা', 'Supplier Ledger')}
          subtitle={
            supplier?.name ??
            bi('একই তালিকায় ক্রয় ও পরিশোধের হিসাব', 'Unified purchase & payment ledger')
          }
          showBack
          rightAction={
            supplier ? (
              <AppIconButton
                accessibilityLabel={bi('সাপ্লায়ার সম্পাদনা', 'Edit Supplier')}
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
        <LoadingState label={bi('সাপ্লায়ারের হিসাব লোড হচ্ছে', 'Loading supplier ledger...')} />
      ) : detailQuery.isError || !supplier ? (
        <ErrorState
          title={bi('সাপ্লায়ারের তথ্য পাওয়া যায়নি', 'Supplier not found')}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.infoRow}>
                <Building2
                  size={16}
                  strokeWidth={1.5}
                  color={colors.textMuted}
                />
                <AppText variant="body" weight="medium">
                  {supplier.name} · {supplier.companyName}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <Phone size={16} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="body" color="secondary" tabular>
                  {digits(supplier.phone)}
                </AppText>
              </View>
              <View style={styles.infoRow}>
                <MapPin size={16} strokeWidth={1.5} color={colors.textMuted} />
                <AppText variant="secondary" color="secondary">
                  {supplier.address}
                </AppText>
              </View>
              {supplier.notes ? (
                <AppText variant="caption" color="muted">
                  {bi('নোট', 'Note')}: {supplier.notes}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label={bi('মোট ক্রয়', 'Total Purchase')}
              amountPaisa={supplier.totalPurchasePaisa}
              style={styles.kpiHalf}
            />
            <AppStatCard
              label={bi('বর্তমান দেনা', 'Current Payable')}
              amountPaisa={Math.max(0, supplier.currentPayablePaisa)}
              valueColor={supplier.currentPayablePaisa > 0 ? 'warning' : 'positive'}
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
              {bi('মোট পরিশোধিত', 'Total Paid')}
            </AppText>
            <CurrencyText
              paisa={supplier.totalPaidPaisa}
              weight="semibold"
              color="positive"
            />
          </View>

          <AppButton
            label={bi('সাপ্লায়ারকে পরিশোধ করুন', 'Pay Supplier')}
            leftIcon={
              <Wallet
                size={17}
                strokeWidth={1.6}
                color={colors.primaryActionText}
              />
            }
            onPress={() => setPayOpen(true)}
            fullWidth
          />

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
              emptyTitle={bi('কোনো লেজার এন্ট্রি নেই', 'No ledger entries')}
              emptyDescription={bi(
                'এই সাপ্লায়ারের কোনো দেনা বা ক্রয়ের হিসাব নেই।',
                'No purchases or payments recorded for this supplier.'
              )}
            />
          </View>
        </View>
      )}

      <SupplierFormSheet
        visible={editOpen}
        existingSupplier={supplier ?? null}
        onClose={() => setEditOpen(false)}
      />

      <SupplierPaymentSheet
        visible={payOpen}
        supplier={supplier ?? null}
        onClose={() => setPayOpen(false)}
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
});
