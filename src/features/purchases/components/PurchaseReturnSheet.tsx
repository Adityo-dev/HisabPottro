import { zodResolver } from '@hookform/resolvers/zod';
import { Minus, Plus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppText,
  CurrencyText,
  PaymentMethodSelector,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { calculateReturnLineRefundPaisa } from '@/lib/utils/calculations/sales.calculation';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { formatQuantity } from '@/lib/utils/number';

import { useReturnPurchaseMutation } from '../hooks/usePurchases';
import {
  purchaseReturnFormSchema,
  type PurchaseReturnFormValues,
} from '../schemas/purchase.schema';
import type { PurchaseDetail } from '../types/purchase.types';

export interface PurchaseReturnSheetProps {
  readonly visible: boolean;
  readonly purchase: PurchaseDetail | null;
  readonly onClose: () => void;
}

function PurchaseReturnBody({
  purchase,
  onClose,
}: {
  readonly purchase: PurchaseDetail;
  readonly onClose: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const returnMutation = useReturnPurchaseMutation();

  const [returnQuantities, setReturnQuantities] = useState<
    Record<string, number>
  >(() => {
    const initial: Record<string, number> = {};
    for (const item of purchase.items) {
      initial[item.id] = 0;
    }
    return initial;
  });

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<PurchaseReturnFormValues>({
    resolver: zodResolver(purchaseReturnFormSchema),
    defaultValues: {
      cashRefundText: '0',
      refundMethod: 'cash',
      note: '',
    },
  });

  const cashRefundText = useWatch({ control, name: 'cashRefundText' });

  const totalReturnCreditPaisa = useMemo(() => {
    return purchase.items.reduce((sum, item) => {
      const qty = returnQuantities[item.id] ?? 0;
      if (qty <= 0) return sum;
      return (
        sum +
        calculateReturnLineRefundPaisa({
          originalLineNetPaisa: item.netTotalPaisa,
          originalSubtotalPaisa: purchase.subtotalPaisa,
          originalGrandTotalPaisa: purchase.grandTotalPaisa,
          originalQty: item.displayQuantity,
          returnQty: qty,
        })
      );
    }, 0);
  }, [purchase, returnQuantities]);

  const maxCashRefundPaisa = Math.max(
    0,
    totalReturnCreditPaisa - purchase.payablePaisa
  );
  const enteredCashRefundPaisa = parseInputToPaisa(cashRefundText ?? '');
  const cashRefundExceedsMax = enteredCashRefundPaisa > maxCashRefundPaisa;
  const cashRefundLiveError = cashRefundExceedsMax
    ? bi(
        purchase.payablePaisa > 0
          ? `দেনা সমন্বয়ের পর সর্বোচ্চ ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))} নগদ ফেরত নেওয়া যাবে`
          : `রিটার্ন মূল্য ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))}-এর বেশি নগদ ফেরত নেওয়া যাবে না`,
        `Max supplier cash refund is ৳ ${(maxCashRefundPaisa / 100).toFixed(2)}`
      )
    : errors.cashRefundText?.message;

  const adjustItemQty = (itemId: string, maxAllowed: number, delta: number) => {
    setReturnQuantities((prev) => {
      const current = prev[itemId] ?? 0;
      const next = Math.max(0, Math.min(maxAllowed, current + delta));
      const updated = { ...prev, [itemId]: next };

      const nextCredit = purchase.items.reduce((sum, item) => {
        const qty = updated[item.id] ?? 0;
        if (qty <= 0) return sum;
        return (
          sum +
          calculateReturnLineRefundPaisa({
            originalLineNetPaisa: item.netTotalPaisa,
            originalSubtotalPaisa: purchase.subtotalPaisa,
            originalGrandTotalPaisa: purchase.grandTotalPaisa,
            originalQty: item.displayQuantity,
            returnQty: qty,
          })
        );
      }, 0);

      const defaultCash = Math.max(0, nextCredit - purchase.payablePaisa);
      setValue('cashRefundText', (defaultCash / 100).toString());

      return updated;
    });
  };

  const onSubmit = async (values: PurchaseReturnFormValues) => {
    const items = Object.entries(returnQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([purchaseItemId, returnDisplayQuantity]) => ({
        purchaseItemId,
        returnDisplayQuantity,
      }));

    if (items.length === 0) {
      showToast(
        bi(
          'কমপক্ষে ১টি পণ্যের ফেরত পরিমাণ নির্বাচন করুন',
          'Select a return quantity for at least 1 item'
        ),
        'error'
      );
      return;
    }

    const cashRefundReceivedPaisa = parseInputToPaisa(values.cashRefundText);
    if (cashRefundReceivedPaisa > maxCashRefundPaisa) {
      setError('cashRefundText', {
        message: bi(
          `সর্বোচ্চ নগদ ফেরত: ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))}`,
          `Max cash refund: ৳ ${(maxCashRefundPaisa / 100).toFixed(2)}`
        ),
      });
      return;
    }

    try {
      await returnMutation.mutateAsync({
        purchaseId: purchase.id,
        items,
        cashRefundReceivedPaisa,
        refundMethod: values.refundMethod,
        note: values.note,
      });
      showToast(
        bi(
          'ক্রয় রিটার্ন ও স্টক সমন্বয় সম্পন্ন হয়েছে',
          'Purchase return and stock adjustment completed'
        ),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('ক্রয় রিটার্ন করা যায়নি', 'Could not process purchase return'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        {purchase.items.map((item) => {
          const maxByBill = Math.max(
            0,
            item.displayQuantity - item.returnedDisplayQuantity
          );
          const selectedQty = returnQuantities[item.id] ?? 0;

          return (
            <AppCard key={item.id} padding="sm">
              <View style={styles.itemRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="secondary" weight="medium">
                    {item.productName}
                  </AppText>
                  <AppText variant="caption" color="muted">
                    {bi('ফেরতযোগ্য:', 'Returnable:')}{' '}
                    {formatQuantity(maxByBill, item.unitName)} ·{' '}
                    {bi('বর্তমান স্টক:', 'Current stock:')}{' '}
                    {digits(item.currentProductStock)}
                  </AppText>
                </View>
                <View style={[styles.stepper, { gap: spacing.xs }]}>
                  <AppIconButton
                    accessibilityLabel={bi('কমান', 'Decrease')}
                    variant="surface"
                    size={32}
                    disabled={selectedQty <= 0}
                    onPress={() => adjustItemQty(item.id, maxByBill, -1)}
                    icon={
                      <Minus
                        size={14}
                        strokeWidth={1.6}
                        color={colors.textPrimary}
                      />
                    }
                  />
                  <AppText variant="body" weight="semibold" style={styles.qtyText}>
                    {digits(selectedQty)}
                  </AppText>
                  <AppIconButton
                    accessibilityLabel={bi('বাড়ান', 'Increase')}
                    variant="surface"
                    size={32}
                    disabled={selectedQty >= maxByBill}
                    onPress={() => adjustItemQty(item.id, maxByBill, 1)}
                    icon={
                      <Plus
                        size={14}
                        strokeWidth={1.6}
                        color={colors.textPrimary}
                      />
                    }
                  />
                </View>
              </View>
            </AppCard>
          );
        })}
      </View>

      <AppCard padding="md">
        <View style={styles.summaryRow}>
          <AppText variant="secondary" color="secondary">
            {bi('আনুপাতিক রিটার্ন মূল্য', 'Proportional Return Value')}
          </AppText>
          <CurrencyText
            paisa={totalReturnCreditPaisa}
            weight="semibold"
            color="positive"
          />
        </View>
      </AppCard>

      <Controller
        control={control}
        name="cashRefundText"
        render={({ field }) => (
          <AppInput
            label={bi(
              'সাপ্লায়ার থেকে নগদ ফেরত প্রাপ্তি (টাকা)',
              'Cash Refund from Supplier (৳)'
            )}
            helperText={bi(
              `সাপ্লায়ার দেনা থাকলে আগে সমন্বয় হবে · সর্বোচ্চ ফেরত: ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))}`,
              `Payable adjusted first · Max cash refund: ৳ ${(maxCashRefundPaisa / 100).toFixed(2)}`
            )}
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            errorText={cashRefundLiveError}
          />
        )}
      />

      <Controller
        control={control}
        name="refundMethod"
        render={({ field }) => (
          <PaymentMethodSelector
            label={bi('প্রাপ্তির মাধ্যম', 'Refund Method')}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label={bi('রিটার্নের কারণ', 'Reason for Return')}
            value={field.value}
            onChangeText={field.onChange}
            placeholder={bi(
              'যেমন: মেয়াদ কম বা ক্ষতিগ্রস্ত মাল',
              'e.g. Short expiry or damaged items'
            )}
            errorText={errors.note?.message}
          />
        )}
      />

      <AppButton
        label={bi('ক্রয় রিটার্ন নিশ্চিত করুন', 'Confirm Purchase Return')}
        variant="danger"
        disabled={cashRefundExceedsMax || totalReturnCreditPaisa <= 0}
        loading={returnMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function PurchaseReturnSheet({
  visible,
  purchase,
  onClose,
}: PurchaseReturnSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('ক্রয় রিটার্ন', 'Purchase Return')}
    >
      {visible && purchase ? (
        <PurchaseReturnBody
          key={purchase.id}
          purchase={purchase}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
