import { useLocalSearchParams } from 'expo-router';
import {
  Banknote,
  Building2,
  MapPin,
  Pencil,
  Phone,
  Wallet,
} from 'lucide-react-native';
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

import { SupplierFormSheet } from '../components/SupplierFormSheet';
import { SupplierPaymentSheet } from '../components/SupplierPaymentSheet';
import { useSupplierDetailQuery } from '../hooks/useSuppliers';

const DETAIL_TABS = [
  { id: 'ledger', label: 'পূর্ণ লেজার' },
  { id: 'payments', label: 'পরিশোধ ইতিহাস' },
] as const;

const LEDGER_LABELS: Record<LedgerEntryType, string> = {
  SALE_CHARGE: 'বিক্রি বিল',
  SALE_PAYMENT: 'নগদ জমা',
  SALE_RETURN_CREDIT: 'বিক্রি রিটার্ন',
  PURCHASE_BILL: 'ক্রয় বিল',
  PURCHASE_PAYMENT: 'ক্রয়ের বিপরীতে পরিশোধ',
  PURCHASE_RETURN_DEBIT: 'ক্রয় রিটার্ন',
  DUE_COLLECTION: 'বাকি আদায়',
  SUPPLIER_PAYMENT: 'বকেয়া পরিশোধ',
  OPENING_BALANCE: 'পূর্বের দেনা জের',
};

export function SupplierDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing } = useAppTheme();

  const detailQuery = useSupplierDetailQuery(id ?? '');
  const [tab, setTab] = useState<'ledger' | 'payments'>('ledger');
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const supplier = detailQuery.data;

  return (
    <AppScreen
      header={
        <AppHeader
          title={supplier?.companyName ?? 'সাপ্লায়ার খাতা'}
          subtitle={supplier?.name ?? 'সাপ্লায়ার লেজার ও দেনা হিসাব'}
          showBack
          rightAction={
            supplier ? (
              <AppIconButton
                accessibilityLabel="সাপ্লায়ার সম্পাদনা"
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
        <LoadingState label="সাপ্লায়ারের হিসাব লোড হচ্ছে" />
      ) : detailQuery.isError || !supplier ? (
        <ErrorState
          title="সাপ্লায়ারের তথ্য পাওয়া যায়নি"
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg }}>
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
                <AppText variant="body" color="secondary">
                  {toBengaliDigits(supplier.phone)}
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
                  নোট: {supplier.notes}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={[styles.kpiRow, { gap: spacing.sm }]}>
            <AppStatCard
              label="মোট ক্রয়"
              amountPaisa={supplier.totalPurchasePaisa}
              style={styles.kpiHalf}
            />
            <AppStatCard
              label="বর্তমান দেনা"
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
              মোট পরিশোধিত
            </AppText>
            <CurrencyText
              paisa={supplier.totalPaidPaisa}
              weight="semibold"
              color="positive"
            />
          </View>

          <AppButton
            label="সাপ্লায়ারকে পরিশোধ করুন"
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

          <AppSegmentedTabs
            options={DETAIL_TABS}
            selectedId={tab}
            onSelect={setTab}
          />

          {tab === 'ledger' ? (
            supplier.ledgerEntries.length === 0 ? (
              <EmptyState
                title="কোনো লেজার এন্ট্রি নেই"
                description="এই সাপ্লায়ারের কোনো দেনা বা ক্রয়ের হিসাব নেই।"
              />
            ) : (
              <AppCard padding="none">
                {supplier.ledgerEntries.map((entry, idx) => {
                  const isBill = entry.creditPaisa > 0;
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
                                isBill ? entry.creditPaisa : entry.debitPaisa
                              }
                              weight="semibold"
                              color={isBill ? 'warning' : 'positive'}
                            />
                            <AppText variant="caption" color="muted">
                              দেনা:{' '}
                              <CurrencyText
                                paisa={entry.runningPayablePaisa}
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
                      {idx < supplier.ledgerEntries.length - 1 ? (
                        <AppDivider />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </AppCard>
            )
          ) : supplier.paymentHistory.length === 0 ? (
            <EmptyState
              icon={
                <Banknote size={20} strokeWidth={1.5} color={colors.textMuted} />
              }
              title="কোনো পরিশোধ ইতিহাস নেই"
              description="পরিশোধিত টাকার বিস্তারিত এখানে দেখা যাবে।"
            />
          ) : (
            <AppCard padding="none">
              {supplier.paymentHistory.map((pay, idx) => (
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
                            tone="neutral"
                          />
                        </View>
                        <AppText variant="caption" color="muted">
                          {formatDateTimeBn(pay.paidAt)}
                        </AppText>
                      </View>
                      <CurrencyText
                        paisa={pay.amountPaisa}
                        weight="semibold"
                        color="primary"
                      />
                    </View>
                    {pay.note ? (
                      <AppText variant="caption" color="secondary">
                        {pay.note}
                      </AppText>
                    ) : null}
                  </View>
                  {idx < supplier.paymentHistory.length - 1 ? (
                    <AppDivider />
                  ) : null}
                </React.Fragment>
              ))}
            </AppCard>
          )}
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
