import { useLocalSearchParams } from 'expo-router';
import { Building2, RotateCcw, Wallet } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppInput,
  AppScreen,
  AppSectionHeader,
  AppText,
  CurrencyText,
  ErrorState,
  LoadingState,
  PaymentMethodSelector,
} from '@/components';
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { formatDateBn, formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import { PurchaseReturnSheet } from '../components/PurchaseReturnSheet';
import {
  usePayPurchaseInvoiceDueMutation,
  usePurchaseDetailQuery,
} from '../hooks/usePurchases';

export function PurchaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const detailQuery = usePurchaseDetailQuery(id ?? '');
  const payDueMutation = usePayPurchaseInvoiceDueMutation();

  const [payOpen, setPayOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethodCode>('cash');

  const purchase = detailQuery.data;
  const canReturnAny =
    purchase?.items.some(
      (item) => item.displayQuantity - item.returnedDisplayQuantity > 0
    ) ?? false;

  const handleOpenPay = () => {
    if (!purchase) return;
    setPayAmountText((purchase.payablePaisa / 100).toString());
    setPayMethod('cash');
    setPayOpen(true);
  };

  const handleConfirmPay = async () => {
    if (!purchase) return;
    const amountPaisa = parseInputToPaisa(payAmountText);
    if (amountPaisa <= 0) {
      showToast('সঠিক পরিমাণ লিখুন', 'error');
      return;
    }

    try {
      await payDueMutation.mutateAsync({
        purchaseId: purchase.id,
        method: payMethod,
        amountPaisa,
      });
      setPayOpen(false);
      showToast('বকেয়া দেনা পরিশোধ হয়েছে', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'পরিশোধ করা যায়নি',
        'error'
      );
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={purchase?.invoiceNo ?? 'ক্রয় চালান'}
          subtitle={
            purchase ? formatDateTimeBn(purchase.purchasedAt) : 'চালানের বিবরণ'
          }
          showBack
        />
      }
    >
      {detailQuery.isLoading ? (
        <LoadingState label="ক্রয় চালানের তথ্য লোড হচ্ছে" />
      ) : detailQuery.isError || !purchase ? (
        <ErrorState
          title="ক্রয় চালান পাওয়া যায়নি"
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.topRow}>
                <View style={styles.supplierInfo}>
                  <Building2
                    size={16}
                    strokeWidth={1.5}
                    color={colors.textMuted}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="semibold">
                      {purchase.companyName}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {purchase.supplierName} ·{' '}
                      {toBengaliDigits(purchase.supplierPhone)}
                    </AppText>
                  </View>
                </View>

                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  <AppBadge
                    label={
                      purchase.paymentStatus === 'paid'
                        ? 'পরিশোধিত'
                        : purchase.paymentStatus === 'partial'
                          ? 'আংশিক'
                          : 'বকেয়া'
                    }
                    tone={
                      purchase.paymentStatus === 'paid'
                        ? 'positive'
                        : purchase.paymentStatus === 'partial'
                          ? 'warning'
                          : 'negative'
                    }
                  />
                  {purchase.status !== 'completed' ? (
                    <AppBadge
                      label={
                        purchase.status === 'returned'
                          ? 'সম্পূর্ণ রিটার্ন'
                          : 'আংশিক রিটার্ন'
                      }
                      tone="neutral"
                    />
                  ) : null}
                </View>
              </View>

              {purchase.note ? (
                <AppText variant="caption" color="secondary">
                  নোট: {purchase.note}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={`ক্রয়কৃত পণ্য (${toBengaliDigits(purchase.items.length)})`}
            />
            <AppCard padding="none">
              {purchase.items.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <View
                    style={[
                      styles.lineRow,
                      {
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.md,
                        gap: spacing.xs,
                      },
                    ]}
                  >
                    <View style={styles.lineTop}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText variant="body" weight="medium">
                          {item.productName}
                        </AppText>
                        <AppText variant="caption" color="muted">
                          {formatQuantity(item.displayQuantity, item.unitName)} x{' '}
                          <CurrencyText
                            paisa={item.unitCostPaisa}
                            variant="caption"
                            color="secondary"
                          />
                        </AppText>
                      </View>
                      <CurrencyText paisa={item.netTotalPaisa} weight="semibold" />
                    </View>
                    {item.batchNumber || item.expiryDate ? (
                      <AppText variant="caption" color="secondary">
                        {item.batchNumber ? `ব্যাচ: ${item.batchNumber}` : ''}
                        {item.batchNumber && item.expiryDate ? ' · ' : ''}
                        {item.expiryDate
                          ? `মেয়াদ: ${formatDateBn(item.expiryDate)}`
                          : ''}
                      </AppText>
                    ) : null}
                    {item.returnedDisplayQuantity > 0 ? (
                      <AppText variant="caption" color="warning">
                        রিটার্ন হয়েছে:{' '}
                        {formatQuantity(
                          item.returnedDisplayQuantity,
                          item.unitName
                        )}
                      </AppText>
                    ) : null}
                  </View>
                  {idx < purchase.items.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              ))}
            </AppCard>
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.xs }}>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="secondary">
                  উপমোট
                </AppText>
                <CurrencyText paisa={purchase.subtotalPaisa} />
              </View>
              {purchase.discountPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    ডিসকাউন্ট
                  </AppText>
                  <CurrencyText
                    paisa={-purchase.discountPaisa}
                    color="positive"
                  />
                </View>
              ) : null}
              {purchase.taxPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    ভ্যাট/খরচ
                  </AppText>
                  <CurrencyText paisa={purchase.taxPaisa} />
                </View>
              ) : null}
              <AppDivider />
              <View style={styles.sumRow}>
                <AppText variant="body" weight="semibold">
                  মোট ক্রয় বিল
                </AppText>
                <CurrencyText
                  paisa={purchase.grandTotalPaisa}
                  variant="title"
                  weight="semibold"
                />
              </View>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="positive">
                  পরিশোধিত
                </AppText>
                <CurrencyText
                  paisa={purchase.paidPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              {purchase.payablePaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="warning">
                    বকেয়া দেনা
                  </AppText>
                  <CurrencyText
                    paisa={purchase.payablePaisa}
                    weight="semibold"
                    color="warning"
                  />
                </View>
              ) : null}
            </View>
          </AppCard>

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            {purchase.payablePaisa > 0 ? (
              <AppButton
                label="দেনা পরিশোধ"
                leftIcon={
                  <Wallet
                    size={16}
                    strokeWidth={1.6}
                    color={colors.primaryActionText}
                  />
                }
                onPress={handleOpenPay}
                style={styles.halfBtn}
              />
            ) : null}
            {canReturnAny ? (
              <AppButton
                label="ক্রয় রিটার্ন"
                variant="secondary"
                leftIcon={
                  <RotateCcw
                    size={16}
                    strokeWidth={1.5}
                    color={colors.textPrimary}
                  />
                }
                onPress={() => setReturnOpen(true)}
                style={styles.halfBtn}
              />
            ) : null}
          </View>

          {purchase.payments.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title="পরিশোধ বিবরণ" />
              <AppCard padding="none">
                {purchase.payments.map((pay, idx) => (
                  <React.Fragment key={pay.id}>
                    <View
                      style={[
                        styles.lineRow,
                        {
                          paddingHorizontal: spacing.lg,
                          paddingVertical: spacing.md,
                          gap: 4,
                        },
                      ]}
                    >
                      <View style={styles.lineTop}>
                        <View style={{ gap: 2 }}>
                          <AppBadge
                            label={
                              PAYMENT_METHOD_LABELS[pay.method] ?? pay.method
                            }
                            tone={pay.direction === 'in' ? 'positive' : 'neutral'}
                          />
                          <AppText variant="caption" color="muted">
                            {formatDateTimeBn(pay.paidAt)}
                          </AppText>
                        </View>
                        <CurrencyText
                          paisa={pay.amountPaisa}
                          weight="semibold"
                          color={pay.direction === 'in' ? 'positive' : 'primary'}
                        />
                      </View>
                      {pay.note ? (
                        <AppText variant="caption" color="secondary">
                          {pay.note}
                        </AppText>
                      ) : null}
                    </View>
                    {idx < purchase.payments.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                ))}
              </AppCard>
            </View>
          ) : null}
        </View>
      )}

      <PurchaseReturnSheet
        visible={returnOpen}
        purchase={purchase ?? null}
        onClose={() => setReturnOpen(false)}
      />

      <AppBottomSheet
        visible={payOpen}
        onClose={() => setPayOpen(false)}
        title="ক্রয় চালানের দেনা পরিশোধ"
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <AppInput
            label="পরিশোধের পরিমাণ (টাকা)"
            value={payAmountText}
            onChangeText={setPayAmountText}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
          />
          <PaymentMethodSelector value={payMethod} onChange={setPayMethod} />
          <AppButton
            label="পরিশোধ নিশ্চিত করুন"
            loading={payDueMutation.isPending}
            onPress={() => void handleConfirmPay()}
            fullWidth
          />
        </View>
      </AppBottomSheet>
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
  supplierInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lineRow: {
    flexDirection: 'column',
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  sumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  halfBtn: {
    flex: 1,
  },
});
