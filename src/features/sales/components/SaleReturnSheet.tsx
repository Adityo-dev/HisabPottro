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

import { useReturnSaleMutation } from '../hooks/useSales';
import {
  saleReturnFormSchema,
  type SaleReturnFormValues,
} from '../schemas/sales.schema';
import type { SaleDetail } from '../types/sales.types';

export interface SaleReturnSheetProps {
  readonly visible: boolean;
  readonly sale: SaleDetail | null;
  readonly onClose: () => void;
}

function SaleReturnBody({
  sale,
  onClose,
}: {
  readonly sale: SaleDetail;
  readonly onClose: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const returnMutation = useReturnSaleMutation();

  const [returnQuantities, setReturnQuantities] = useState<
    Record<string, number>
  >(() => {
    const initial: Record<string, number> = {};
    for (const item of sale.items) {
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
  } = useForm<SaleReturnFormValues>({
    resolver: zodResolver(saleReturnFormSchema),
    defaultValues: {
      cashRefundText: '0',
      refundMethod: 'cash',
      note: '',
    },
  });

  const cashRefundText = useWatch({ control, name: 'cashRefundText' });

  const totalRefundPaisa = useMemo(() => {
    return sale.items.reduce((sum, item) => {
      const qty = returnQuantities[item.id] ?? 0;
      if (qty <= 0) return sum;
      return (
        sum +
        calculateReturnLineRefundPaisa({
          originalLineNetPaisa: item.netTotalPaisa,
          originalSubtotalPaisa: sale.subtotalPaisa,
          originalGrandTotalPaisa: sale.grandTotalPaisa,
          originalQty: item.displayQuantity,
          returnQty: qty,
        })
      );
    }, 0);
  }, [sale, returnQuantities]);

  const maxCashRefundPaisa = Math.max(0, totalRefundPaisa - sale.duePaisa);
  const enteredCashRefundPaisa = parseInputToPaisa(cashRefundText ?? '');
  const cashRefundExceedsMax = enteredCashRefundPaisa > maxCashRefundPaisa;
  const cashRefundLiveError = cashRefundExceedsMax
    ? bi(
        sale.duePaisa > 0
          ? `বকেয়া সমন্বয়ের পর সর্বোচ্চ ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))} নগদ ফেরত দেওয়া যাবে`
          : `রিটার্ন মূল্য ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))}-এর বেশি নগদ ফেরত দেওয়া যাবে না`,
        `Max refundable cash is ৳ ${(maxCashRefundPaisa / 100).toFixed(2)}`
      )
    : errors.cashRefundText?.message;

  const adjustItemQty = (itemId: string, maxAllowed: number, delta: number) => {
    setReturnQuantities((prev) => {
      const current = prev[itemId] ?? 0;
      const next = Math.max(0, Math.min(maxAllowed, current + delta));
      const updated = { ...prev, [itemId]: next };

      const nextRefundTotal = sale.items.reduce((sum, item) => {
        const qty = updated[item.id] ?? 0;
        if (qty <= 0) return sum;
        return (
          sum +
          calculateReturnLineRefundPaisa({
            originalLineNetPaisa: item.netTotalPaisa,
            originalSubtotalPaisa: sale.subtotalPaisa,
            originalGrandTotalPaisa: sale.grandTotalPaisa,
            originalQty: item.displayQuantity,
            returnQty: qty,
          })
        );
      }, 0);

      const defaultCash =
        sale.customerId === null
          ? nextRefundTotal
          : Math.max(0, nextRefundTotal - sale.duePaisa);
      setValue('cashRefundText', (defaultCash / 100).toString());

      return updated;
    });
  };

  const onSubmit = async (values: SaleReturnFormValues) => {
    const items = Object.entries(returnQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([saleItemId, returnDisplayQuantity]) => ({
        saleItemId,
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

    const cashRefundPaisa = parseInputToPaisa(values.cashRefundText);
    if (cashRefundPaisa > maxCashRefundPaisa) {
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
        saleId: sale.id,
        items,
        cashRefundPaisa,
        refundMethod: values.refundMethod,
        note: values.note,
      });
      showToast(
        bi(
          'বিক্রি রিটার্ন ও স্টক সমন্বয় সম্পন্ন হয়েছে',
          'Sale return and stock adjustment completed'
        ),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('রিটার্ন সম্পন্ন করা যায়নি', 'Could not complete return'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        {sale.items.map((item) => {
          const maxReturn = Math.max(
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
                    {formatQuantity(maxReturn, item.unitName)}
                  </AppText>
                </View>
                <View style={[styles.stepper, { gap: spacing.xs }]}>
                  <AppIconButton
                    accessibilityLabel={bi('কমান', 'Decrease')}
                    variant="surface"
                    size={32}
                    disabled={selectedQty <= 0}
                    onPress={() => adjustItemQty(item.id, maxReturn, -1)}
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
                    disabled={selectedQty >= maxReturn}
                    onPress={() => adjustItemQty(item.id, maxReturn, 1)}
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
        <View style={styles.refundSummaryRow}>
          <AppText variant="secondary" color="secondary">
            {bi('আনুপাতিক রিটার্ন মূল্য', 'Proportional Return Value')}
          </AppText>
          <CurrencyText
            paisa={totalRefundPaisa}
            weight="semibold"
            color="negative"
          />
        </View>
      </AppCard>

      <Controller
        control={control}
        name="cashRefundText"
        render={({ field }) => (
          <AppInput
            label={bi('নগদ ফেরত পরিমাণ (টাকা)', 'Cash Refund Amount (৳)')}
            helperText={bi(
              `বকেয়া থাকলে তা আগে সমন্বয় হবে · সর্বোচ্চ নগদ ফেরত: ৳ ${digits((maxCashRefundPaisa / 100).toFixed(2))}`,
              `Due adjusted first · Max cash refund: ৳ ${(maxCashRefundPaisa / 100).toFixed(2)}`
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
            label={bi('ফেরতের মাধ্যম', 'Refund Method')}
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
              'যেমন: পণ্যের সাইজ মিলেনি',
              'e.g. Product size mismatch'
            )}
            errorText={errors.note?.message}
          />
        )}
      />

      <AppButton
        label={bi('রিটার্ন নিশ্চিত করুন', 'Confirm Return')}
        variant="danger"
        disabled={cashRefundExceedsMax || totalRefundPaisa <= 0}
        loading={returnMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function SaleReturnSheet({
  visible,
  sale,
  onClose,
}: SaleReturnSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('বিক্রি রিটার্ন', 'Sale Return')}
    >
      {visible && sale ? (
        <SaleReturnBody key={sale.id} sale={sale} onClose={onClose} />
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
  refundSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
