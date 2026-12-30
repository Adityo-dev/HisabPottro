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
import { PAYMENT_METHOD_LABELS, type PaymentMethodCode } from '@/lib/constants/app';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { formatDateTimeBn } from '@/lib/utils/date';
import { toBengaliDigits } from '@/lib/utils/digits';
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
  const showToast = useUiStore((s) => s.showToast);

  const detailQuery = useSaleDetailQuery(id ?? '');
  const collectDueMutation = useCollectSaleInvoiceDueMutation();

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethodCode>('cash');

  const sale = detailQuery.data;

  const canReturnAny =
    sale?.items.some(
      (item) => item.displayQuantity - item.returnedDisplayQuantity > 0
    ) ?? false;

  const handleOpenCollect = () => {
    if (!sale) return;
    setPayAmountText((sale.duePaisa / 100).toString());
    setPayMethod('cash');
    setCollectOpen(true);
  };

  const handleConfirmCollect = async () => {
    if (!sale) return;
    const amountPaisa = parseInputToPaisa(payAmountText);
    if (amountPaisa <= 0) {
      showToast('সঠিক পরিমাণ লিখুন', 'error');
      return;
    }

    try {
      await collectDueMutation.mutateAsync({
        saleId: sale.id,
        method: payMethod,
        amountPaisa,
      });
      setCollectOpen(false);
      showToast('বাকি টাকা জমা হয়েছে', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'জমা করা যায়নি',
        'error'
      );
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={sale?.invoiceNo ?? 'বিক্রি চালান'}
          subtitle={sale ? formatDateTimeBn(sale.soldAt) : 'চালানের বিবরণ'}
          showBack
          rightAction={
            sale ? (
              <AppButton
                label="রসিদ"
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
        <LoadingState label="চালানের তথ্য লোড হচ্ছে" />
      ) : detailQuery.isError || !sale ? (
        <ErrorState
          title="বিক্রির চালান পাওয়া যায়নি"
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
                        {toBengaliDigits(sale.customerPhone)}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                <View style={[styles.badgesRow, { gap: spacing.xs }]}>
                  <AppBadge
                    label={
                      sale.paymentStatus === 'paid'
                        ? 'পরিশোধিত'
                        : sale.paymentStatus === 'partial'
                          ? 'আংশিক'
                          : 'বাকি'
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
                          ? 'সম্পূর্ণ রিটার্ন'
                          : 'আংশিক রিটার্ন'
                      }
                      tone="neutral"
                    />
                  ) : null}
                </View>
              </View>

              {sale.note ? (
                <AppText variant="caption" color="secondary">
                  নোট: {sale.note}
                </AppText>
              ) : null}
            </View>
          </AppCard>

          <View style={{ gap: spacing.sm }}>
            <AppSectionHeader
              title={`বিক্রিত পণ্য (${toBengaliDigits(sale.items.length)})`}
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
                          {item.discountPaisa > 0 ? ' (ছাড়সহ)' : ''}
                        </AppText>
                      </View>
                      <CurrencyText paisa={item.netTotalPaisa} weight="semibold" />
                    </View>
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
                  {idx < sale.items.length - 1 ? <AppDivider /> : null}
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
                <CurrencyText paisa={sale.subtotalPaisa} />
              </View>
              {sale.discountPaisa > 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    ডিসকাউন্ট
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
                    ট্যাক্স
                  </AppText>
                  <CurrencyText paisa={sale.taxPaisa} />
                </View>
              ) : null}
              {sale.roundOffPaisa !== 0 ? (
                <View style={styles.sumRow}>
                  <AppText variant="secondary" color="secondary">
                    রাউন্ড অফ
                  </AppText>
                  <CurrencyText paisa={sale.roundOffPaisa} />
                </View>
              ) : null}
              <AppDivider />
              <View style={styles.sumRow}>
                <AppText variant="body" weight="semibold">
                  সর্বমোট বিল
                </AppText>
                <CurrencyText
                  paisa={sale.grandTotalPaisa}
                  variant="title"
                  weight="semibold"
                />
              </View>
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="positive">
                  জমা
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
                    বাকি পাওনা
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
                label="বাকি আদায়"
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
                label="পণ্য রিটার্ন"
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
              <AppSectionHeader title="পেমেন্ট বিবরণ" />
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
                            label={
                              PAYMENT_METHOD_LABELS[pay.method] ?? pay.method
                            }
                            tone={
                              pay.direction === 'in' ? 'positive' : 'negative'
                            }
                          />
                          <AppText variant="caption" color="muted">
                            {formatDateTimeBn(pay.paidAt)}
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
        title="চালানের বাকি আদায়"
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <AppInput
            label="আদায়ের পরিমাণ (টাকা)"
            value={payAmountText}
            onChangeText={setPayAmountText}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
          />
          <PaymentMethodSelector value={payMethod} onChange={setPayMethod} />
          <AppButton
            label="জমা নিশ্চিত করুন"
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
