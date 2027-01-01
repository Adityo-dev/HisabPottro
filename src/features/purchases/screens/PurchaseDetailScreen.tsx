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
import {
  getPaymentMethodLabel,
  type PaymentMethodCode,
} from '@/lib/constants/app';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { formatDateBn, formatDateTimeBn } from '@/lib/utils/date';
import { formatQuantity } from '@/lib/utils/number';

import { PurchaseReturnSheet } from '../components/PurchaseReturnSheet';
import {
  usePayPurchaseInvoiceDueMutation,
  usePurchaseDetailQuery,
} from '../hooks/usePurchases';

export function PurchaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const detailQuery = usePurchaseDetailQuery(id ?? '');
  const payDueMutation = usePayPurchaseInvoiceDueMutation();

  const [payOpen, setPayOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payAmountError, setPayAmountError] = useState<string | undefined>(
    undefined
  );
  const [payMethod, setPayMethod] = useState<PaymentMethodCode>('cash');

  const purchase = detailQuery.data;
  const maxPayablePaisa = Math.max(0, purchase?.payablePaisa ?? 0);
  const enteredPayPaisa = parseInputToPaisa(payAmountText);
  const payExceedsDue = Boolean(purchase) && enteredPayPaisa > maxPayablePaisa;
  const canReturnAny =
    purchase?.items.some(
      (item) => item.displayQuantity - item.returnedDisplayQuantity > 0
    ) ?? false;

  const handleOpenPay = () => {
    if (!purchase) return;
    setPayAmountText((purchase.payablePaisa / 100).toString());
    setPayAmountError(undefined);
    setPayMethod('cash');
    setPayOpen(true);
  };

  const handleConfirmPay = async () => {
    if (!purchase) return;
    const amountPaisa = parseInputToPaisa(payAmountText);
    if (amountPaisa <= 0) {
      setPayAmountError(bi('সঠিক পরিমাণ লিখুন', 'Enter a valid amount'));
      return;
    }
    if (amountPaisa > maxPayablePaisa) {
      setPayAmountError(
        bi(
          `বকেয়া দেনা ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}-এর বেশি পরিশোধ করা যাবে না`,
          `Cannot pay more than invoice payable (৳ ${(maxPayablePaisa / 100).toFixed(2)})`
        )
      );
      return;
    }
    setPayAmountError(undefined);

    try {
      await payDueMutation.mutateAsync({
        purchaseId: purchase.id,
        method: payMethod,
        amountPaisa,
      });
      setPayOpen(false);
      showToast(bi('বকেয়া দেনা পরিশোধ হয়েছে', 'Payable due settled'), 'success');
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('পরিশোধ করা যায়নি', 'Could not record payment'),
        'error'
      );
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={purchase?.invoiceNo ?? bi('ক্রয় চালান', 'Purchase Invoice')}
          subtitle={
            purchase
              ? formatDateTimeBn(purchase.purchasedAt, locale)
              : bi('চালানের বিবরণ', 'Invoice Details')
          }
          showBack
        />
      }
    >
      {detailQuery.isLoading ? (
        <LoadingState label={bi('ক্রয় চালানের তথ্য লোড হচ্ছে', 'Loading purchase invoice')} />
      ) : detailQuery.isError || !purchase ? (
        <ErrorState
          title={bi('ক্রয় চালান পাওয়া যায়নি', 'Purchase invoice not found')}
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
                      {purchase.supplierName} · {digits(purchase.supplierPhone)}
                    </AppText>
                  </View>
                </View>

                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  <AppBadge
                    label={
                      purchase.paymentStatus === 'paid'
                        ? t('common.paid')
                        : purchase.paymentStatus === 'partial'
                          ? t('common.partial')
                          : t('common.unpaid')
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
                          ? bi('সম্পূর্ণ রিটার্ন', 'Full Return')
                          : bi('আংশিক রিটার্ন', 'Partial Return')
                      }
                      tone="neutral"
                    />
                  ) : null}
                </View>
              </View>

              {purchase.note ? (
                <AppText variant="caption" color="secondary">
                  {bi('নোট:', 'Note:')} {purchase.note}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                `ক্রয়কৃত পণ্য (${digits(purchase.items.length)})`,
                `Purchased Items (${digits(purchase.items.length)})`
              )}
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
                        {item.batchNumber
                          ? `${bi('ব্যাচ:', 'Batch:')} ${item.batchNumber}`
                          : ''}
                        {item.batchNumber && item.expiryDate ? ' · ' : ''}
                        {item.expiryDate
                          ? `${bi('মেয়াদ:', 'Expiry:')} ${formatDateBn(
                              item.expiryDate,
                              false,
                              locale
                            )}`
                          : ''}
                      </AppText>
                    ) : null}
                    {item.returnedDisplayQuantity > 0 ? (
                      <AppText variant="caption" color="warning">
                        {bi('রিটার্ন হয়েছে:', 'Returned:')}{' '}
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
                  {t('common.subtotal')}
                </AppText>
                <CurrencyText paisa={purchase.subtotalPaisa} />
              </View>
              {purchase.discountPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    {t('common.discount')}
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
                    {bi('ভ্যাট/খরচ', 'VAT / Tax')}
                  </AppText>
                  <CurrencyText paisa={purchase.taxPaisa} />
                </View>
              ) : null}
              <AppDivider />
              <View style={styles.sumRow}>
                <AppText variant="body" weight="semibold">
                  {bi('মোট ক্রয় বিল', 'Grand Total')}
                </AppText>
                <CurrencyText
                  paisa={purchase.grandTotalPaisa}
                  variant="title"
                  weight="semibold"
                />
              </View>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="positive">
                  {t('common.paid')}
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
                    {bi('বকেয়া দেনা', 'Payable Due')}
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
                label={bi('দেনা পরিশোধ', 'Pay Payable')}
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
                label={bi('ক্রয় রিটার্ন', 'Purchase Return')}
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
              <AppSectionHeader title={bi('পরিশোধ বিবরণ', 'Payment History')} />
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
                            label={getPaymentMethodLabel(pay.method, locale)}
                            tone={pay.direction === 'in' ? 'positive' : 'neutral'}
                          />
                          <AppText variant="caption" color="muted">
                            {formatDateTimeBn(pay.paidAt, locale)}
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
        title={bi('ক্রয় চালানের দেনা পরিশোধ', 'Pay Purchase Payable')}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <AppInput
            label={bi('পরিশোধের পরিমাণ (টাকা)', 'Payment Amount (৳)')}
            value={payAmountText}
            onChangeText={(txt) => {
              setPayAmountText(txt);
              setPayAmountError(undefined);
            }}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            helperText={bi(
              `সর্বোচ্চ পরিশোধযোগ্য দেনা: ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}`,
              `Max payable due: ৳ ${(maxPayablePaisa / 100).toFixed(2)}`
            )}
            errorText={
              payExceedsDue
                ? bi(
                    `বকেয়া দেনা ৳ ${digits((maxPayablePaisa / 100).toFixed(2))}-এর বেশি পরিশোধ করা যাবে না`,
                    `Cannot pay more than invoice payable (৳ ${(maxPayablePaisa / 100).toFixed(2)})`
                  )
                : payAmountError
            }
          />
          <PaymentMethodSelector value={payMethod} onChange={setPayMethod} />
          <AppButton
            label={bi('পরিশোধ নিশ্চিত করুন', 'Confirm Payment')}
            disabled={payExceedsDue}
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
