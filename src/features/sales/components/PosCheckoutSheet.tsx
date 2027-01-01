import { Minus, Plus, Trash2, UserPlus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppIconButton,
  AppInput,
  AppSegmentedTabs,
  AppSelect,
  AppSwitch,
  AppText,
  buildInitialPaymentLine,
  CurrencyText,
  type DraftPaymentLine,
  MultiPaymentEditor,
  parsePaymentLinesPaisa,
} from '@/components';
import { CustomerFormSheet } from '@/features/customers/components/CustomerFormSheet';
import { useCustomersQuery } from '@/features/customers/hooks/useCustomers';
import { useTranslation } from '@/lib/i18n';
import { useCartStore } from '@/lib/stores/cart.store';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import {
  calculateDueAmountPaisa,
  calculatePaidAmountPaisa,
} from '@/lib/utils/calculations/payment.calculation';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
  type DiscountMode,
} from '@/lib/utils/calculations/sales.calculation';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity, localizeUnitName } from '@/lib/utils/number';

import {
  useCreateSaleMutation,
  useShopCheckoutSettingsQuery,
} from '../hooks/useSales';

export interface PosCheckoutSheetProps {
  readonly visible: boolean;
  readonly onClose: () => void;
  readonly onSaleCreated: (saleId: string) => void;
}

function PosCheckoutBody({
  allowNegativeStock,
  defaultTaxPercent,
  defaultRoundToTaka,
  onClose,
  onSaleCreated,
}: {
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number;
  readonly defaultRoundToTaka: boolean;
  readonly onClose: () => void;
  readonly onSaleCreated: (saleId: string) => void;
}) {
  const { colors, radius, spacing } = useAppTheme();
  const { locale, t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const discountModes = useMemo(
    () => [
      { id: 'fixed' as const, label: bi('টাকা (৳)', 'Amount (৳)') },
      { id: 'percent' as const, label: bi('শতাংশ (%)', 'Percent (%)') },
    ],
    [bi]
  );

  const items = useCartStore((s) => s.items);
  const customerId = useCartStore((s) => s.customerId);
  const orderDiscountMode = useCartStore((s) => s.orderDiscountMode);
  const orderDiscountValue = useCartStore((s) => s.orderDiscountValue);
  const note = useCartStore((s) => s.note);

  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const toggleItemUnit = useCartStore((s) => s.toggleItemUnit);
  const updateItemDiscount = useCartStore((s) => s.updateItemDiscount);
  const removeItem = useCartStore((s) => s.removeItem);
  const setCustomerId = useCartStore((s) => s.setCustomerId);
  const setOrderDiscount = useCartStore((s) => s.setOrderDiscount);
  const setNote = useCartStore((s) => s.setNote);
  const clearCart = useCartStore((s) => s.clearCart);

  const customersQuery = useCustomersQuery();
  const createSaleMutation = useCreateSaleMutation();

  const [taxRatePercent, setTaxRatePercent] = useState(defaultTaxPercent);
  const [roundToTaka, setRoundToTaka] = useState(defaultRoundToTaka);
  const [discountInput, setDiscountInput] = useState(() =>
    orderDiscountValue > 0
      ? (orderDiscountMode === 'fixed'
          ? orderDiscountValue / 100
          : orderDiscountValue
        ).toString()
      : ''
  );
  const [taxInput, setTaxInput] = useState(() =>
    defaultTaxPercent > 0 ? defaultTaxPercent.toString() : '0'
  );
  const [customPaymentLines, setCustomPaymentLines] = useState<
    readonly DraftPaymentLine[] | null
  >(null);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        lines: items.map((item) => ({
          quantity: item.quantity,
          unitPricePaisa: item.unitPricePaisa,
          lineDiscountPaisa: item.discountPaisa,
        })),
        orderDiscountMode,
        orderDiscountValue,
        taxRatePercent,
        roundToTaka,
      }),
    [items, orderDiscountMode, orderDiscountValue, taxRatePercent, roundToTaka]
  );

  const effectivePaymentLines = useMemo(
    () =>
      customPaymentLines ?? [buildInitialPaymentLine(totals.grandTotalPaisa)],
    [customPaymentLines, totals.grandTotalPaisa]
  );

  const customerOptions = useMemo(
    () => [
      {
        value: '__walkin__',
        label: bi('নগদ কাস্টমার (সাধারণ বিক্রি)', 'Walk-in Customer (Cash Sale)'),
      },
      ...(customersQuery.data ?? []).map((c) => ({
        value: c.id,
        label: c.name,
        subtitle: `${digits(c.phone)} · ${bi('বাকি:', 'Due:')} ${digits(
          Math.max(0, Math.round(c.currentDuePaisa / 100))
        )} ৳`,
      })),
    ],
    [bi, customersQuery.data, digits]
  );

  const parsedPayments = parsePaymentLinesPaisa(effectivePaymentLines);
  const tenderedPaisa = calculatePaidAmountPaisa(parsedPayments);
  const appliedPaidPaisa = Math.min(totals.grandTotalPaisa, tenderedPaisa);
  const duePaisa = calculateDueAmountPaisa(
    totals.grandTotalPaisa,
    appliedPaidPaisa
  );

  const handleDiscountTextChange = (
    text: string,
    mode: DiscountMode = orderDiscountMode
  ) => {
    setDiscountInput(text);
    const val =
      mode === 'fixed'
        ? parseInputToPaisa(text)
        : Math.min(100, Math.max(0, parseBilingualNumber(text) ?? 0));
    setOrderDiscount(mode, Number.isFinite(val) ? val : 0);
  };

  const handleConfirmSale = async () => {
    if (items.length === 0) {
      showToast(bi('কার্টে কোনো পণ্য নেই', 'Cart is empty'), 'error');
      return;
    }
    if (duePaisa > 0 && !customerId) {
      showToast(
        bi('বাকি বিক্রির জন্য কাস্টমার নির্বাচন করুন', 'Select a customer for credit sale'),
        'error'
      );
      return;
    }

    try {
      const saleId = await createSaleMutation.mutateAsync({
        customerId,
        items: items.map((entry) => ({
          productId: entry.productId,
          variantId: entry.variantId,
          productName: entry.name,
          unitName: entry.unitName,
          displayQuantity: entry.quantity,
          conversionFactor:
            entry.unitMode === 'pack' ? entry.packConversionFactor : 1,
          unitPricePaisa: entry.unitPricePaisa,
          costPricePaisa: entry.baseUnitCostPricePaisa,
          lineDiscountPaisa: entry.discountPaisa,
        })),
        orderDiscountMode,
        orderDiscountValue,
        taxRatePercent,
        roundToTaka,
        payments: parsedPayments,
        note: note || null,
      });

      clearCart();
      onClose();
      showToast(
        bi('বিক্রি সফলভাবে সম্পন্ন হয়েছে', 'Sale completed successfully'),
        'success'
      );
      onSaleCreated(saleId);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('বিক্রি সংরক্ষণ করা যায়নি', 'Could not save sale'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      <View style={{ gap: spacing.sm }}>
        {items.map((item) => {
          const lineNet = calculateLineItemNetPaisa({
            quantity: item.quantity,
            unitPricePaisa: item.unitPricePaisa,
            lineDiscountPaisa: item.discountPaisa,
          });
          const hasPack =
            Boolean(item.packUnit) && item.packConversionFactor > 1;

          return (
            <AppCard
              key={`${item.productId}-${item.variantId ?? 'base'}`}
              padding="sm"
            >
              <View style={{ gap: spacing.xs }}>
                <View style={styles.lineTop}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="medium" numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      <CurrencyText
                        paisa={item.unitPricePaisa}
                        variant="caption"
                        color="secondary"
                      />{' '}
                      / {localizeUnitName(item.unitName, locale)}
                    </AppText>
                  </View>
                  <AppIconButton
                    accessibilityLabel={bi('কার্ট থেকে মুছুন', 'Remove from cart')}
                    variant="ghost"
                    size={32}
                    onPress={() => removeItem(item.productId, item.variantId)}
                    icon={
                      <Trash2
                        size={15}
                        strokeWidth={1.5}
                        color={colors.negative}
                      />
                    }
                  />
                </View>

                <View style={styles.lineBottom}>
                  <View style={[styles.qtyRow, { gap: spacing.xs }]}>
                    <AppIconButton
                      accessibilityLabel={bi('পরিমাণ কমান', 'Decrease quantity')}
                      variant="surface"
                      size={32}
                      onPress={() =>
                        updateQuantity(
                          item.productId,
                          item.variantId,
                          item.quantity - 1
                        )
                      }
                      icon={
                        <Minus
                          size={14}
                          strokeWidth={1.6}
                          color={colors.textPrimary}
                        />
                      }
                    />
                    <AppText
                      variant="body"
                      weight="semibold"
                      style={styles.qtyVal}
                    >
                      {formatQuantity(item.quantity, item.unitName)}
                    </AppText>
                    <AppIconButton
                      accessibilityLabel={bi('পরিমাণ বাড়ান', 'Increase quantity')}
                      variant="surface"
                      size={32}
                      onPress={() => {
                        const factor =
                          item.unitMode === 'pack'
                            ? item.packConversionFactor
                            : 1;
                        const nextBase = (item.quantity + 1) * factor;
                        if (
                          !allowNegativeStock &&
                          nextBase > item.availableBaseStock
                        ) {
                          showToast(
                            bi(
                              `${item.name}-এর পর্যাপ্ত স্টক নেই`,
                              `Insufficient stock for ${item.name}`
                            ),
                            'error'
                          );
                          return;
                        }
                        updateQuantity(
                          item.productId,
                          item.variantId,
                          item.quantity + 1
                        );
                      }}
                      icon={
                        <Plus
                          size={14}
                          strokeWidth={1.6}
                          color={colors.textPrimary}
                        />
                      }
                    />
                    {hasPack ? (
                      <AppButton
                        label={
                          item.unitMode === 'pack'
                            ? bi(
                                `${item.baseUnit}-এ`,
                                `In ${localizeUnitName(item.baseUnit, 'en')}`
                              )
                            : bi(
                                `${item.packUnit}-এ`,
                                `In ${localizeUnitName(item.packUnit ?? '', 'en')}`
                              )
                        }
                        variant="secondary"
                        size="sm"
                        onPress={() => {
                          if (item.unitMode === 'base' && !allowNegativeStock) {
                            const nextPackBase =
                              item.quantity * item.packConversionFactor;
                            if (nextPackBase > item.availableBaseStock) {
                              showToast(
                                bi(
                                  `${item.name}-এর প্যাক পরিমাণের জন্য পর্যাপ্ত স্টক নেই`,
                                  `Insufficient stock for pack quantity of ${item.name}`
                                ),
                                'error'
                              );
                              return;
                            }
                          }
                          toggleItemUnit(item.productId, item.variantId);
                        }}
                      />
                    ) : null}
                  </View>
                  <CurrencyText paisa={lineNet} weight="semibold" />
                </View>

                <View style={styles.discountRow}>
                  <AppInput
                    label={bi('আইটেম ছাড় (টাকা)', 'Item Discount (৳)')}
                    value={
                      item.discountPaisa > 0
                        ? (item.discountPaisa / 100).toString()
                        : ''
                    }
                    onChangeText={(txt) =>
                      updateItemDiscount(
                        item.productId,
                        item.variantId,
                        parseInputToPaisa(txt)
                      )
                    }
                    numericMode={{ allowDecimal: true }}
                    keyboardType="decimal-pad"
                    placeholder={digits('0')}
                    containerStyle={{ flex: 1 }}
                  />
                </View>
              </View>
            </AppCard>
          );
        })}
      </View>

      <View style={{ gap: spacing.xs }}>
        <View style={styles.customerHeader}>
          <AppText variant="secondary" color="secondary" weight="medium">
            {bi('কাস্টমার নির্বাচন', 'Select Customer')}
          </AppText>
          <AppButton
            label={bi('নতুন কাস্টমার', 'New Customer')}
            variant="ghost"
            size="sm"
            leftIcon={
              <UserPlus size={14} strokeWidth={1.5} color={colors.accentText} />
            }
            onPress={() => setAddCustomerOpen(true)}
          />
        </View>
        <AppSelect
          value={customerId ?? '__walkin__'}
          options={customerOptions}
          searchable
          sheetTitle={bi('কাস্টমার নির্বাচন করুন', 'Select Customer')}
          onChange={(val) =>
            setCustomerId(val === '__walkin__' ? null : val)
          }
        />
      </View>

      <AppCard padding="md">
        <View style={{ gap: spacing.md }}>
          <AppText variant="body" weight="semibold">
            {bi('বিল ও ডিসকাউন্ট হিসাব', 'Bill & Discount Summary')}
          </AppText>

          <AppSegmentedTabs
            options={discountModes}
            selectedId={orderDiscountMode}
            onSelect={(nextMode) => {
              handleDiscountTextChange(discountInput, nextMode);
            }}
          />

          <View style={[styles.twoCols, { gap: spacing.sm }]}>
            <AppInput
              label={
                orderDiscountMode === 'fixed'
                  ? bi('মোট ছাড় (টাকা)', 'Order Discount (৳)')
                  : bi('মোট ছাড় (%)', 'Order Discount (%)')
              }
              value={discountInput}
              onChangeText={(txt) => handleDiscountTextChange(txt)}
              numericMode={{ allowDecimal: true }}
              keyboardType="decimal-pad"
              placeholder={digits('0')}
              containerStyle={styles.halfCol}
            />
            <AppInput
              label={bi('ভ্যাট / ট্যাক্স (%)', 'VAT / Tax (%)')}
              value={taxInput}
              onChangeText={(txt) => {
                setTaxInput(txt);
                const n = parseBilingualNumber(txt) ?? 0;
                setTaxRatePercent(
                  Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0
                );
              }}
              numericMode={{ allowDecimal: true }}
              keyboardType="decimal-pad"
              placeholder={digits('0')}
              containerStyle={styles.halfCol}
            />
          </View>

          <View style={styles.switchRow}>
            <AppText variant="secondary" color="secondary">
              {bi('টাকার ভগ্নাংশ রাউন্ড-অফ', 'Round Total to Whole Taka')}
            </AppText>
            <AppSwitch value={roundToTaka} onValueChange={setRoundToTaka} />
          </View>

          <AppDivider />

          <View style={{ gap: 4 }}>
            <View style={styles.sumRow}>
              <AppText variant="secondary" color="secondary">
                {t('common.subtotal')}
              </AppText>
              <CurrencyText paisa={totals.subtotalPaisa} />
            </View>
            {totals.orderDiscountPaisa > 0 ? (
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="secondary">
                  {bi('অর্ডার ডিসকাউন্ট', 'Order Discount')}
                </AppText>
                <CurrencyText
                  paisa={-totals.orderDiscountPaisa}
                  color="positive"
                />
              </View>
            ) : null}
            {totals.taxPaisa > 0 ? (
              <View style={styles.sumRow}>
                <AppText variant="secondary" color="secondary">
                  {t('common.tax')}
                </AppText>
                <CurrencyText paisa={totals.taxPaisa} />
              </View>
            ) : null}
            <View style={styles.sumRow}>
              <AppText variant="body" weight="semibold">
                {t('common.grandTotal')}
              </AppText>
              <CurrencyText
                paisa={totals.grandTotalPaisa}
                variant="title"
                weight="semibold"
              />
            </View>
          </View>
        </View>
      </AppCard>

      <MultiPaymentEditor
        grandTotalPaisa={totals.grandTotalPaisa}
        lines={effectivePaymentLines}
        onChangeLines={setCustomPaymentLines}
        dueLabel={bi('কাস্টমারের বাকি থাকবে', 'Customer Due')}
      />

      {duePaisa > 0 && !customerId ? (
        <View
          style={[
            styles.warnBox,
            {
              backgroundColor: colors.negativeSubtle,
              borderColor: colors.negative,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="secondary" color="negative" weight="medium">
            {bi(
              'বাকি রাখতে চাইলে উপরে একজন কাস্টমার নির্বাচন করুন',
              'Select a customer above to record credit due'
            )}
          </AppText>
        </View>
      ) : null}

      <AppInput
        label={bi('চালান নোট (ঐচ্ছিক)', 'Invoice Note (Optional)')}
        value={note}
        onChangeText={setNote}
        placeholder={bi(
          'ক্রেতা বা ডেলিভারি সংক্রান্ত নোট',
          'Note about customer or delivery'
        )}
      />

      <AppButton
        label={bi(
          'বিক্রি নিশ্চিত করুন ও রসিদ দেখুন',
          'Confirm Sale & View Receipt'
        )}
        loading={createSaleMutation.isPending}
        disabled={duePaisa > 0 && !customerId}
        onPress={() => void handleConfirmSale()}
        fullWidth
      />

      <CustomerFormSheet
        visible={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
        onSaved={(newId) => setCustomerId(newId)}
      />
    </View>
  );
}

export function PosCheckoutSheet({
  visible,
  onClose,
  onSaleCreated,
}: PosCheckoutSheetProps) {
  const { bi, digits } = useTranslation();
  const itemCount = useCartStore((s) => s.items.length);
  const settingsQuery = useShopCheckoutSettingsQuery();

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi(
        `কার্ট ও বিল (${digits(itemCount)})`,
        `Cart & Checkout (${digits(itemCount)})`
      )}
      maxHeightPercent={92}
    >
      {visible ? (
        <PosCheckoutBody
          allowNegativeStock={settingsQuery.data?.allowNegativeStock ?? false}
          defaultTaxPercent={settingsQuery.data?.defaultTaxPercent ?? 0}
          defaultRoundToTaka={settingsQuery.data?.roundToTaka ?? false}
          onClose={onClose}
          onSaleCreated={onSaleCreated}
        />
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lineBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyVal: {
    minWidth: 52,
    textAlign: 'center',
  },
  discountRow: {
    flexDirection: 'row',
  },
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  twoCols: {
    flexDirection: 'row',
  },
  halfCol: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  warnBox: {
    borderWidth: 1,
  },
});
