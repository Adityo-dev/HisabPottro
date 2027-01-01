import { useLocalSearchParams } from 'expo-router';
import {
  Printer,
  RotateCcw,
  User,
  Wallet,
} from 'lucide-react-native';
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
import { formatDateTimeBn } from '@/lib/utils/date';
import { formatQuantity } from '@/lib/utils/number';

import { ReceiptPreviewSheet } from '../components/ReceiptPreviewSheet';
import { SaleReturnSheet } from '../components/SaleReturnSheet';
import {
  useCollectSaleInvoiceDueMutation,
  useSaleDetailQuery,
} from '../hooks/useSales';

export function SaleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useAppTheme();
  const { bi, locale, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const detailQuery = useSaleDetailQuery(id ?? '');
  const collectDueMutation = useCollectSaleInvoiceDueMutation();

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payAmountError, setPayAmountError] = useState<string | undefined>(
    undefined
  );
  const [payMethod, setPayMethod] = useState<PaymentMethodCode>('cash');

  const sale = detailQuery.data;
  const maxCollectiblePaisa = Math.max(0, sale?.duePaisa ?? 0);
  const enteredCollectPaisa = parseInputToPaisa(payAmountText);
  const collectExceedsDue = Boolean(sale) && enteredCollectPaisa > maxCollectiblePaisa;

  const canReturnAny =
    sale?.items.some(
      (item) => item.displayQuantity - item.returnedDisplayQuantity > 0
    ) ?? false;

  const handleOpenCollect = () => {
    if (!sale) return;
    setPayAmountText((sale.duePaisa / 100).toString());
    setPayAmountError(undefined);
    setPayMethod('cash');
    setCollectOpen(true);
  };

  const handleConfirmCollect = async () => {
    if (!sale) return;
    const amountPaisa = parseInputToPaisa(payAmountText);
    if (amountPaisa <= 0) {
      setPayAmountError(bi('সঠিক পরিমাণ লিখুন', 'Enter a valid amount'));
      return;
    }
    if (amountPaisa > maxCollectiblePaisa) {
      setPayAmountError(
        bi(
          `চালানের বকেয়া ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}-এর বেশি আদায় করা যাবে না`,
          `Cannot collect more than invoice due (৳ ${(maxCollectiblePaisa / 100).toFixed(2)})`
        )
      );
      return;
    }
    setPayAmountError(undefined);

    try {
      await collectDueMutation.mutateAsync({
        saleId: sale.id,
        method: payMethod,
        amountPaisa,
      });
      setCollectOpen(false);
      showToast(bi('বাকি টাকা জমা হয়েছে', 'Payment recorded'), 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : bi('জমা করা যায়নি', 'Failed to collect payment'),
        'error'
      );
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={sale?.invoiceNo ?? bi('বিক্রি চালান', 'Sales Invoice')}
          subtitle={
            sale
              ? formatDateTimeBn(sale.soldAt, locale)
              : bi('চালানের বিবরণ', 'Invoice Details')
          }
          showBack
          rightAction={
            sale ? (
              <AppButton
                label={bi('রসিদ', 'Receipt')}
                variant="secondary"
                size="sm"
                leftIcon={
                  <Printer
                    size={15}
                    strokeWidth={1.5}
                    color={colors.textPrimary}
                  />
                }
                onPress={() => setReceiptOpen(true)}
              />
            ) : undefined
          }
        />
      }
    >
      {detailQuery.isLoading ? (
        <LoadingState label={bi('চালানের তথ্য লোড হচ্ছে', 'Loading invoice...')} />
      ) : detailQuery.isError || !sale ? (
        <ErrorState
          title={bi('বিক্রির চালান পাওয়া যায়নি', 'Invoice not found')}
          onRetry={() => void detailQuery.refetch()}
        />
      ) : (
        <View style={{ gap: spacing.lg }}>
          <AppCard padding="md">
            <View style={{ gap: spacing.sm }}>
              <View style={styles.topMetaRow}>
                <View style={styles.customerInfo}>
                  <User size={16} strokeWidth={1.5} color={colors.textMuted} />
                  <View style={{ gap: 2 }}>
                    <AppText variant="body" weight="semibold">
                      {sale.customerName}
                    </AppText>
                    {sale.customerPhone ? (
                      <AppText variant="caption" color="muted">
                        {digits(sale.customerPhone)}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  <AppBadge
                    label={
                      sale.paymentStatus === 'paid'
                        ? bi('পরিশোধিত', 'Paid')
                        : sale.paymentStatus === 'partial'
                          ? bi('আংশিক', 'Partial')
                          : bi('বাকি', 'Due')
                    }
                    tone={
                      sale.paymentStatus === 'paid'
                        ? 'positive'
                        : sale.paymentStatus === 'partial'
                          ? 'warning'
                          : 'negative'
                    }
                  />
                  {sale.status !== 'completed' ? (
                    <AppBadge
                      label={
                        sale.status === 'returned'
                          ? bi('সম্পূর্ণ রিটার্ন', 'Fully Returned')
                          : bi('আংশিক রিটার্ন', 'Partial Return')
                      }
                      tone="neutral"
                    />
                  ) : null}
                </View>
              </View>

              {sale.note ? (
                <AppText variant="caption" color="secondary">
                  {bi('নোট: ', 'Note: ')}
                  {sale.note}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={bi(
                `বিক্রিত পণ্য (${digits(sale.items.length)})`,
                `Sold Items (${digits(sale.items.length)})`
              )}
            />
            <AppCard padding="none">
              {sale.items.map((item, idx) => (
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
                            paisa={item.unitPricePaisa}
                            variant="caption"
                            color="secondary"
                          />
                          {item.discountPaisa > 0 ? bi(' (ছাড়সহ)', ' (with disc.)') : ''}
                        </AppText>
                      </View>
                      <CurrencyText paisa={item.netTotalPaisa} weight="semibold" />
                    </View>
                    {item.returnedDisplayQuantity > 0 ? (
                      <AppText variant="caption" color="warning">
                        {bi('রিটার্ন হয়েছে: ', 'Returned: ')}
                        {formatQuantity(
                          item.returnedDisplayQuantity,
                          item.unitName
                        )}
                      </AppText>
                    ) : null}
                  </View>
                  {idx < sale.items.length - 1 ? <AppDivider /> : null}
                </React.Fragment>
              ))}
            </AppCard>
          </View>

          <AppCard padding="md">
            <View style={{ gap: spacing.xs }}>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('উপমোট', 'Subtotal')}
                </AppText>
                <CurrencyText paisa={sale.subtotalPaisa} />
              </View>
              {sale.discountPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    {bi('ডিসকাউন্ট', 'Discount')}
                  </AppText>
                  <CurrencyText
                    paisa={-sale.discountPaisa}
                    color="positive"
                  />
                </View>
              ) : null}
              {sale.taxPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    {bi('ট্যাক্স', 'Tax')}
                  </AppText>
                  <CurrencyText paisa={sale.taxPaisa} />
                </View>
              ) : null}
              {sale.roundOffPaisa !== 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    {bi('রাউন্ড অফ', 'Round Off')}
                  </AppText>
                  <CurrencyText paisa={sale.roundOffPaisa} />
                </View>
              ) : null}
              <AppDivider />
              <View style={styles.sumRow}>
                <AppText variant="body" weight="semibold">
                  {bi('সর্বমোট বিল', 'Grand Total')}
                </AppText>
                <CurrencyText
                  paisa={sale.grandTotalPaisa}
                  variant="title"
                  weight="semibold"
                />
              </View>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="positive">
                  {bi('জমা', 'Paid')}
                </AppText>
                <CurrencyText
                  paisa={sale.paidPaisa}
                  weight="semibold"
                  color="positive"
                />
              </View>
              {sale.duePaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="negative">
                    {bi('বাকি পাওনা', 'Due Balance')}
                  </AppText>
                  <CurrencyText
                    paisa={sale.duePaisa}
                    weight="semibold"
                    color="negative"
                  />
                </View>
              ) : null}
            </View>
          </AppCard>

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            {sale.duePaisa > 0 ? (
              <AppButton
                label={bi('বাকি আদায়', 'Collect Due')}
                leftIcon={
                  <Wallet
                    size={16}
                    strokeWidth={1.6}
                    color={colors.primaryActionText}
                  />
                }
                onPress={handleOpenCollect}
                style={styles.halfBtn}
              />
            ) : null}
            {canReturnAny ? (
              <AppButton
                label={bi('পণ্য রিটার্ন', 'Return Items')}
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

          {sale.payments.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <AppSectionHeader title={bi('পেমেন্ট বিবরণ', 'Payment History')} />
              <AppCard padding="none">
                {sale.payments.map((pay, idx) => (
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
                            tone={
                              pay.direction === 'in' ? 'positive' : 'negative'
                            }
                          />
                          <AppText variant="caption" color="muted">
                            {formatDateTimeBn(pay.paidAt, locale)}
                          </AppText>
                        </View>
                        <CurrencyText
                          paisa={pay.amountPaisa}
                          weight="semibold"
                          color={
                            pay.direction === 'in' ? 'positive' : 'negative'
                          }
                        />
                      </View>
                      {pay.note ? (
                        <AppText variant="caption" color="secondary">
                          {pay.note}
                        </AppText>
                      ) : null}
                    </View>
                    {idx < sale.payments.length - 1 ? <AppDivider /> : null}
                  </React.Fragment>
                ))}
              </AppCard>
            </View>
          ) : null}
        </View>
      )}

      <ReceiptPreviewSheet
        visible={receiptOpen}
        sale={sale ?? null}
        onClose={() => setReceiptOpen(false)}
      />

      <SaleReturnSheet
        visible={returnOpen}
        sale={sale ?? null}
        onClose={() => setReturnOpen(false)}
      />

      <AppBottomSheet
        visible={collectOpen}
        onClose={() => setCollectOpen(false)}
        title={bi('চালানের বাকি আদায়', 'Collect Invoice Due')}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <AppInput
            label={bi('আদায়ের পরিমাণ (টাকা)', 'Amount (BDT)')}
            value={payAmountText}
            onChangeText={(txt) => {
              setPayAmountText(txt);
              setPayAmountError(undefined);
            }}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            helperText={bi(
              `সর্বোচ্চ আদায়যোগ্য বাকি: ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}`,
              `Max collectible due: ৳ ${(maxCollectiblePaisa / 100).toFixed(2)}`
            )}
            errorText={
              collectExceedsDue
                ? bi(
                    `চালানের বকেয়া ৳ ${digits((maxCollectiblePaisa / 100).toFixed(2))}-এর বেশি আদায় করা যাবে না`,
                    `Cannot collect more than invoice due (৳ ${(maxCollectiblePaisa / 100).toFixed(2)})`
                  )
                : payAmountError
            }
          />
          <PaymentMethodSelector value={payMethod} onChange={setPayMethod} />
          <AppButton
            label={bi('জমা নিশ্চিত করুন', 'Confirm Payment')}
            disabled={collectExceedsDue}
            loading={collectDueMutation.isPending}
            onPress={() => void handleConfirmCollect()}
            fullWidth
          />
        </View>
      </AppBottomSheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  customerInfo: {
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
