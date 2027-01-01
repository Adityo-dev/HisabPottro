import { useRouter } from 'expo-router';
import { Minus, Plus, Trash2, UserPlus } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppIconButton,
  AppInput,
  AppScreen,
  AppSearchInput,
  AppSectionHeader,
  AppSegmentedTabs,
  AppSelect,
  AppText,
  buildInitialPaymentLine,
  CurrencyText,
  type DraftPaymentLine,
  MultiPaymentEditor,
  parsePaymentLinesPaisa,
} from '@/components';
import { SupplierFormSheet } from '@/features/suppliers/components/SupplierFormSheet';
import { useSuppliersQuery } from '@/features/suppliers/hooks/useSuppliers';
import { ROUTES } from '@/lib/constants/routes';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
  type DiscountMode,
} from '@/lib/utils/calculations/sales.calculation';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity, localizeUnitName } from '@/lib/utils/number';

import {
  useCreatePurchaseMutation,
  usePurchaseProductsQuery,
} from '../hooks/usePurchases';
import type { PurchaseProductOption } from '../types/purchase.types';

interface DraftPurchaseLine {
  readonly product: PurchaseProductOption;
  readonly unitMode: 'base' | 'pack';
  readonly quantity: number;
  readonly unitCostPaisa: number;
  readonly discountPaisa: number;
  readonly batchNumber: string;
  readonly expiryDate: string;
}

export function NewPurchaseScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const { bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const discountModes = useMemo(
    () => [
      { id: 'fixed' as const, label: bi('টাকা (৳)', 'Amount (৳)') },
      { id: 'percent' as const, label: bi('শতাংশ (%)', 'Percent (%)') },
    ],
    [bi]
  );

  const [supplierId, setSupplierId] = useState<string>('');
  const [addSupplierOpen, setAddSupplierOpen] = useState(false);

  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const debouncedProductSearch = useDebounce(productSearch, 200);

  const [lines, setLines] = useState<readonly DraftPurchaseLine[]>([]);
  const [discountMode, setDiscountMode] = useState<DiscountMode>('fixed');
  const [discountInput, setDiscountInput] = useState('');
  const [taxInput, setTaxInput] = useState('0');
  const [note, setNote] = useState('');

  const [paymentLines, setPaymentLines] = useState<readonly DraftPaymentLine[]>([
    buildInitialPaymentLine(0),
  ]);

  const suppliersQuery = useSuppliersQuery();
  const productsQuery = usePurchaseProductsQuery(debouncedProductSearch);
  const createPurchaseMutation = useCreatePurchaseMutation();

  const supplierOptions = useMemo(
    () =>
      (suppliersQuery.data ?? []).map((sp) => ({
        value: sp.id,
        label: sp.companyName,
        subtitle: `${sp.name} · ${bi('দেনা:', 'Payable:')} ${digits(
          Math.max(0, Math.round(sp.currentPayablePaisa / 100))
        )} ৳`,
      })),
    [bi, digits, suppliersQuery.data]
  );

  const orderDiscountValue = useMemo(() => {
    if (discountMode === 'fixed') {
      return parseInputToPaisa(discountInput);
    }
    const n = parseBilingualNumber(discountInput) ?? 0;
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
  }, [discountMode, discountInput]);

  const taxRatePercent = useMemo(() => {
    const n = parseBilingualNumber(taxInput) ?? 0;
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
  }, [taxInput]);

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        lines: lines.map((line) => ({
          quantity: line.quantity,
          unitPricePaisa: line.unitCostPaisa,
          lineDiscountPaisa: line.discountPaisa,
        })),
        orderDiscountMode: discountMode,
        orderDiscountValue,
        taxRatePercent,
      }),
    [lines, discountMode, orderDiscountValue, taxRatePercent]
  );

  const addProductLine = (product: PurchaseProductOption) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.product.id === product.id);
      if (idx !== -1) {
        return prev.map((l, i) =>
          i === idx ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [
        ...prev,
        {
          product,
          unitMode: 'base',
          quantity: 1,
          unitCostPaisa: product.purchasePricePaisa,
          discountPaisa: 0,
          batchNumber: '',
          expiryDate: '',
        },
      ];
    });
    setProductPickerOpen(false);
  };

  const updateLine = (
    productId: string,
    updater: (line: DraftPurchaseLine) => DraftPurchaseLine
  ) => {
    setLines((prev) =>
      prev.map((line) =>
        line.product.id === productId ? updater(line) : line
      )
    );
  };

  const removeLine = (productId: string) => {
    setLines((prev) => prev.filter((line) => line.product.id !== productId));
  };

  const syncFullPayment = () => {
    setPaymentLines([
      buildInitialPaymentLine(
        totals.grandTotalPaisa,
        paymentLines[0]?.method ?? 'cash'
      ),
    ]);
  };

  const handleSavePurchase = async () => {
    if (!supplierId) {
      showToast(bi('একজন সাপ্লায়ার নির্বাচন করুন', 'Select a supplier'), 'error');
      return;
    }
    if (lines.length === 0) {
      showToast(bi('কমপক্ষে একটি পণ্য যোগ করুন', 'Add at least one product'), 'error');
      return;
    }
    const invalidCostLine = lines.find(
      (l) => l.quantity <= 0 || l.unitCostPaisa <= 0
    );
    if (invalidCostLine) {
      showToast(
        bi(
          `${invalidCostLine.product.name}-এর পরিমাণ ও ক্রয় দর ০-এর বেশি হতে হবে`,
          `Quantity and unit cost must be greater than 0 for ${invalidCostLine.product.name}`
        ),
        'error'
      );
      return;
    }

    try {
      const purchaseId = await createPurchaseMutation.mutateAsync({
        supplierId,
        items: lines.map((line) => {
          const factor =
            line.unitMode === 'pack' ? line.product.packConversionFactor : 1;
          const unitName =
            line.unitMode === 'pack' && line.product.packUnit
              ? line.product.packUnit
              : line.product.baseUnit;
          return {
            productId: line.product.id,
            productName: line.product.name,
            unitName,
            displayQuantity: line.quantity,
            conversionFactor: factor,
            unitCostPaisa: line.unitCostPaisa,
            lineDiscountPaisa: line.discountPaisa,
            batchNumber: line.batchNumber.trim() || null,
            expiryDate: line.expiryDate.trim() || null,
          };
        }),
        orderDiscountMode: discountMode,
        orderDiscountValue,
        taxRatePercent,
        payments: parsePaymentLinesPaisa(paymentLines),
        note: note || null,
      });
      showToast(
        bi('ক্রয় চালান ও স্টক সংরক্ষিত হয়েছে', 'Purchase invoice and stock saved'),
        'success'
      );
      router.replace(ROUTES.purchases.detail(purchaseId));
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('ক্রয় সংরক্ষণ করা যায়নি', 'Could not save purchase'),
        'error'
      );
    }
  };

  return (
    <AppScreen
      header={
        <AppHeader
          title={bi('নতুন ক্রয়', 'New Purchase')}
          subtitle={bi('সাপ্লায়ার থেকে মালামাল এন্ট্রি', 'Stock entry from supplier')}
          showBack
        />
      }
    >
      <View style={{ gap: spacing.xs }}>
        <View style={styles.supplierHeader}>
          <AppText variant="secondary" color="secondary" weight="medium">
            {bi('সাপ্লায়ার নির্বাচন', 'Select Supplier')}
          </AppText>
          <AppButton
            label={bi('নতুন সাপ্লায়ার', 'New Supplier')}
            variant="ghost"
            size="sm"
            leftIcon={
              <UserPlus size={14} strokeWidth={1.5} color={colors.accentText} />
            }
            onPress={() => setAddSupplierOpen(true)}
          />
        </View>
        <AppSelect
          value={supplierId || null}
          placeholder={bi('সাপ্লায়ার বেছে নিন', 'Choose a supplier')}
          options={supplierOptions}
          searchable
          sheetTitle={bi('সাপ্লায়ার তালিকা', 'Supplier List')}
          onChange={setSupplierId}
        />
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppSectionHeader
          title={bi(
            `ক্রয় পণ্য তালিকা (${digits(lines.length)})`,
            `Purchase Items (${digits(lines.length)})`
          )}
          actionLabel={bi('+ পণ্য যোগ', '+ Add Item')}
          onActionPress={() => {
            setProductSearch('');
            setProductPickerOpen(true);
          }}
        />

        {lines.length === 0 ? (
          <AppCard padding="md">
            <View style={{ gap: spacing.sm, alignItems: 'center' }}>
              <AppText variant="secondary" color="muted">
                {bi('এখনো কোনো পণ্য যোগ করা হয়নি', 'No products added yet')}
              </AppText>
              <AppButton
                label={bi('পণ্য নির্বাচন করুন', 'Select Product')}
                variant="secondary"
                size="sm"
                leftIcon={
                  <Plus
                    size={15}
                    strokeWidth={1.6}
                    color={colors.textPrimary}
                  />
                }
                onPress={() => {
                  setProductSearch('');
                  setProductPickerOpen(true);
                }}
              />
            </View>
          </AppCard>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {lines.map((line) => {
              const p = line.product;
              const hasPack =
                Boolean(p.packUnit) && p.packConversionFactor > 1;
              const unitName =
                line.unitMode === 'pack' && p.packUnit
                  ? p.packUnit
                  : p.baseUnit;
              const lineNet = calculateLineItemNetPaisa({
                quantity: line.quantity,
                unitPricePaisa: line.unitCostPaisa,
                lineDiscountPaisa: line.discountPaisa,
              });

              return (
                <AppCard key={p.id} padding="md">
                  <View style={{ gap: spacing.sm }}>
                    <View style={styles.lineTop}>
                      <View style={{ flex: 1 }}>
                        <AppText variant="body" weight="semibold">
                          {p.name}
                        </AppText>
                        <AppText variant="caption" color="muted">
                          {bi('বর্তমান স্টক:', 'Current stock:')}{' '}
                          {formatQuantity(p.currentStock, p.baseUnit)}
                        </AppText>
                      </View>
                      <AppIconButton
                        accessibilityLabel={bi('লাইন মুছুন', 'Remove item')}
                        variant="ghost"
                        size={32}
                        onPress={() => removeLine(p.id)}
                        icon={
                          <Trash2
                            size={15}
                            strokeWidth={1.5}
                            color={colors.negative}
                          />
                        }
                      />
                    </View>

                    <View style={styles.qtyRow}>
                      <View style={[styles.stepper, { gap: spacing.xs }]}>
                        <AppIconButton
                          accessibilityLabel={bi('কমান', 'Decrease')}
                          variant="surface"
                          size={32}
                          onPress={() =>
                            updateLine(p.id, (cur) => ({
                              ...cur,
                              quantity: Math.max(1, cur.quantity - 1),
                            }))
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
                          style={styles.qtyLabel}
                        >
                          {formatQuantity(line.quantity, unitName)}
                        </AppText>
                        <AppIconButton
                          accessibilityLabel={bi('বাড়ান', 'Increase')}
                          variant="surface"
                          size={32}
                          onPress={() =>
                            updateLine(p.id, (cur) => ({
                              ...cur,
                              quantity: cur.quantity + 1,
                            }))
                          }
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
                              line.unitMode === 'pack'
                                ? bi(
                                    `${p.baseUnit}-এ`,
                                    `In ${localizeUnitName(p.baseUnit, 'en')}`
                                  )
                                : bi(
                                    `${p.packUnit}-এ`,
                                    `In ${localizeUnitName(p.packUnit ?? '', 'en')}`
                                  )
                            }
                            variant="secondary"
                            size="sm"
                            onPress={() =>
                              updateLine(p.id, (cur) => {
                                const nextMode =
                                  cur.unitMode === 'base' ? 'pack' : 'base';
                                const nextCost =
                                  nextMode === 'pack'
                                    ? p.purchasePricePaisa *
                                      p.packConversionFactor
                                    : p.purchasePricePaisa;
                                return {
                                  ...cur,
                                  unitMode: nextMode,
                                  unitCostPaisa: nextCost,
                                };
                              })
                            }
                          />
                        ) : null}
                      </View>
                      <CurrencyText paisa={lineNet} weight="semibold" />
                    </View>

                    <View style={[styles.twoCols, { gap: spacing.sm }]}>
                      <AppInput
                        label={bi(
                          `ক্রয় দর (প্রতি ${unitName})`,
                          `Unit Cost (per ${localizeUnitName(unitName, 'en')})`
                        )}
                        value={(line.unitCostPaisa / 100).toString()}
                        onChangeText={(txt) =>
                          updateLine(p.id, (cur) => ({
                            ...cur,
                            unitCostPaisa: parseInputToPaisa(txt),
                          }))
                        }
                        numericMode={{ allowDecimal: true }}
                        keyboardType="decimal-pad"
                        containerStyle={styles.halfCol}
                      />
                      <AppInput
                        label={bi('ছাড় (টাকা)', 'Discount (৳)')}
                        value={
                          line.discountPaisa > 0
                            ? (line.discountPaisa / 100).toString()
                            : ''
                        }
                        onChangeText={(txt) =>
                          updateLine(p.id, (cur) => ({
                            ...cur,
                            discountPaisa: parseInputToPaisa(txt),
                          }))
                        }
                        numericMode={{ allowDecimal: true }}
                        keyboardType="decimal-pad"
                        placeholder={digits('0')}
                        containerStyle={styles.halfCol}
                      />
                    </View>

                    {p.trackExpiry ? (
                      <View style={[styles.twoCols, { gap: spacing.sm }]}>
                        <AppInput
                          label={bi('ব্যাচ নম্বর', 'Batch Number')}
                          value={line.batchNumber}
                          onChangeText={(txt) =>
                            updateLine(p.id, (cur) => ({
                              ...cur,
                              batchNumber: txt,
                            }))
                          }
                          placeholder="B-2027"
                          containerStyle={styles.halfCol}
                        />
                        <AppInput
                          label={bi('মেয়াদ (YYYY-MM-DD)', 'Expiry (YYYY-MM-DD)')}
                          value={line.expiryDate}
                          onChangeText={(txt) =>
                            updateLine(p.id, (cur) => ({
                              ...cur,
                              expiryDate: txt,
                            }))
                          }
                          placeholder="2027-12-31"
                          containerStyle={styles.halfCol}
                        />
                      </View>
                    ) : null}
                  </View>
                </AppCard>
              );
            })}
          </View>
        )}
      </View>

      {lines.length > 0 ? (
        <>
          <AppCard padding="md">
            <View style={{ gap: spacing.md }}>
              <AppText variant="body" weight="semibold">
                {bi('ক্রয় বিল ও ডিসকাউন্ট', 'Purchase Bill & Discount')}
              </AppText>
              <AppSegmentedTabs
                options={discountModes}
                selectedId={discountMode}
                onSelect={setDiscountMode}
              />
              <View style={[styles.twoCols, { gap: spacing.sm }]}>
                <AppInput
                  label={
                    discountMode === 'fixed'
                      ? bi('অতিরিক্ত ছাড় (টাকা)', 'Extra Discount (৳)')
                      : bi('অতিরিক্ত ছাড় (%)', 'Extra Discount (%)')
                  }
                  value={discountInput}
                  onChangeText={setDiscountInput}
                  numericMode={{ allowDecimal: true }}
                  keyboardType="decimal-pad"
                  placeholder={digits('0')}
                  containerStyle={styles.halfCol}
                />
                <AppInput
                  label={bi('ভ্যাট / খরচ (%)', 'VAT / Cost (%)')}
                  value={taxInput}
                  onChangeText={setTaxInput}
                  numericMode={{ allowDecimal: true }}
                  keyboardType="decimal-pad"
                  placeholder={digits('0')}
                  containerStyle={styles.halfCol}
                />
              </View>
              <AppDivider />
              <View style={styles.sumRow}>
                <AppText variant="body" weight="semibold">
                  {bi('মোট ক্রয় বিল', 'Grand Total')}
                </AppText>
                <CurrencyText
                  paisa={totals.grandTotalPaisa}
                  variant="title"
                  weight="semibold"
                />
              </View>
              <AppButton
                label={bi('পুরো বিল পরিশোধে বসান', 'Set Full Payment')}
                variant="secondary"
                size="sm"
                onPress={syncFullPayment}
              />
            </View>
          </AppCard>

          <MultiPaymentEditor
            grandTotalPaisa={totals.grandTotalPaisa}
            lines={paymentLines}
            onChangeLines={setPaymentLines}
            allowOverpaymentChange={false}
            dueLabel={bi('সাপ্লায়ার দেনা থাকবে', 'Supplier Payable')}
          />

          <AppInput
            label={bi('ক্রয় নোট (ঐচ্ছিক)', 'Purchase Note (Optional)')}
            value={note}
            onChangeText={setNote}
            placeholder={bi(
              'চালান বা পরিবহন সংক্রান্ত নোট',
              'Note about invoice or transport'
            )}
          />

          <AppButton
            label={bi('ক্রয় চালান নিশ্চিত করুন', 'Confirm Purchase Invoice')}
            loading={createPurchaseMutation.isPending}
            onPress={() => void handleSavePurchase()}
            fullWidth
          />
        </>
      ) : null}

      <AppBottomSheet
        visible={productPickerOpen}
        onClose={() => setProductPickerOpen(false)}
        title={bi('ক্রয়ের জন্য পণ্য নির্বাচন', 'Select Product to Purchase')}
      >
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          <AppSearchInput
            value={productSearch}
            onChangeText={setProductSearch}
            placeholder={bi('পণ্য বা SKU খুঁজুন', 'Search product or SKU')}
          />
          {(productsQuery.data ?? []).map((product) => (
            <Pressable
              key={product.id}
              onPress={() => addProductLine(product)}
            >
              <AppCard padding="sm">
                <View style={styles.pickerRow}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="medium">
                      {product.name}
                    </AppText>
                    <AppText variant="caption" color="muted">
                      {bi('স্টক:', 'Stock:')}{' '}
                      {formatQuantity(product.currentStock, product.baseUnit)} ·{' '}
                      {bi('ক্রয় দর:', 'Cost:')}{' '}
                      <CurrencyText
                        paisa={product.purchasePricePaisa}
                        variant="caption"
                        color="secondary"
                      />
                    </AppText>
                  </View>
                  <Plus size={18} strokeWidth={1.6} color={colors.accentText} />
                </View>
              </AppCard>
            </Pressable>
          ))}
        </View>
      </AppBottomSheet>

      <SupplierFormSheet
        visible={addSupplierOpen}
        onClose={() => setAddSupplierOpen(false)}
        onSaved={(newId) => setSupplierId(newId)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  supplierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyLabel: {
    minWidth: 52,
    textAlign: 'center',
  },
  twoCols: {
    flexDirection: 'row',
  },
  halfCol: {
    flex: 1,
  },
  sumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
