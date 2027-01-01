import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  AppText,
} from '@/components';
import { useShopCheckoutSettingsQuery } from '@/features/sales/hooks/useSales';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity, localizeUnitName } from '@/lib/utils/number';

import { useStockAdjustmentMutation } from '../hooks/useInventory';
import {
  stockAdjustmentFormSchema,
  type StockAdjustmentFormValues,
} from '../schemas/inventory.schema';
import type { InventoryItemSummary } from '../types/inventory.types';

export interface StockAdjustmentSheetProps {
  readonly visible: boolean;
  readonly product: InventoryItemSummary | null;
  readonly onClose: () => void;
}

function StockAdjustmentFormBody({
  product,
  onClose,
}: {
  readonly product: InventoryItemSummary;
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const { locale, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const settingsQuery = useShopCheckoutSettingsQuery();
  const allowNegativeStock = settingsQuery.data?.allowNegativeStock ?? false;
  const adjustMutation = useStockAdjustmentMutation();
  const [direction, setDirection] = useState<'in' | 'out'>('in');

  const directionTabs = useMemo(
    () => [
      { id: 'in' as const, label: bi('স্টক বাড়ান (+)', 'Stock In (+)') },
      { id: 'out' as const, label: bi('স্টক কমান (-)', 'Stock Out (-)') },
    ],
    [bi]
  );

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentFormSchema),
    defaultValues: {
      direction: 'in',
      unitMode: 'base',
      quantityText: '',
      unitCostText: (product.purchasePricePaisa / 100).toString(),
      batchNumber: product.nearestBatchNumber ?? '',
      expiryDate: product.nearestExpiryDate ?? '',
      note: '',
    },
  });

  const watchedQtyText = useWatch({ control, name: 'quantityText' });
  const watchedUnitMode = useWatch({ control, name: 'unitMode' });
  const factor =
    watchedUnitMode === 'pack'
      ? Math.max(1, product.packConversionFactor)
      : 1;
  const enteredBaseQty = (parseBilingualNumber(watchedQtyText ?? '') ?? 0) * factor;
  const exceedsStockOut =
    direction === 'out' &&
    !allowNegativeStock &&
    enteredBaseQty > product.currentStock;
  const stockOutError = exceedsStockOut
    ? bi(
        `বর্তমান স্টক ${formatQuantity(product.currentStock, product.baseUnit)}-এর বেশি কমানো যাবে না`,
        `Cannot reduce more than current stock (${formatQuantity(product.currentStock, product.baseUnit)})`
      )
    : errors.quantityText?.message;

  const unitTabs =
    product.packUnit && product.packConversionFactor > 1
      ? [
          {
            id: 'base' as const,
            label: localizeUnitName(product.baseUnit, locale),
          },
          {
            id: 'pack' as const,
            label: `${localizeUnitName(product.packUnit, locale)} (${digits(
              product.packConversionFactor
            )} ${localizeUnitName(product.baseUnit, locale)})`,
          },
        ]
      : null;

  const onSubmit = async (values: StockAdjustmentFormValues) => {
    const qty = parseBilingualNumber(values.quantityText) ?? 0;
    const submitFactor =
      values.unitMode === 'pack'
        ? Math.max(1, product.packConversionFactor)
        : 1;
    if (
      values.direction === 'out' &&
      !allowNegativeStock &&
      qty * submitFactor > product.currentStock
    ) {
      setError('quantityText', {
        message: bi(
          `বর্তমান স্টক ${formatQuantity(product.currentStock, product.baseUnit)}-এর বেশি কমানো যাবে না`,
          `Cannot reduce more than current stock (${formatQuantity(product.currentStock, product.baseUnit)})`
        ),
      });
      return;
    }
    const unitCostPaisa = values.unitCostText.trim()
      ? parseInputToPaisa(values.unitCostText)
      : product.purchasePricePaisa;

    try {
      await adjustMutation.mutateAsync({
        productId: product.id,
        direction: values.direction,
        unitMode: values.unitMode,
        quantity: qty,
        unitCostPaisa,
        batchNumber: values.batchNumber,
        expiryDate: values.expiryDate,
        note: values.note,
      });
      showToast(
        bi('স্টক সফলভাবে সমন্বয় হয়েছে', 'Stock adjusted successfully'),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('স্টক সমন্বয় করা যায়নি', 'Could not adjust stock'),
        'error'
      );
    }
  };

  return (
    <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="body" weight="semibold">
          {product.name}
        </AppText>
        <AppText variant="secondary" color="secondary">
          {bi('বর্তমান স্টক:', 'Current Stock:')}{' '}
          {formatQuantity(product.currentStock, product.baseUnit)}
        </AppText>
      </View>

      <AppSegmentedTabs
        options={directionTabs}
        selectedId={direction}
        onSelect={(next) => {
          setDirection(next);
          setValue('direction', next);
        }}
      />

      {unitTabs ? (
        <Controller
          control={control}
          name="unitMode"
          render={({ field }) => (
            <AppSegmentedTabs
              options={unitTabs}
              selectedId={field.value}
              onSelect={field.onChange}
            />
          )}
        />
      ) : null}

      <Controller
        control={control}
        name="quantityText"
        render={({ field }) => (
          <AppInput
            label={bi('পরিমাণ', 'Quantity')}
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder={bi('যেমন: ৫', 'e.g. 5')}
            errorText={stockOutError}
          />
        )}
      />

      {direction === 'in' ? (
        <Controller
          control={control}
          name="unitCostText"
          render={({ field }) => (
            <AppInput
              label={bi(
                `একক ক্রয়মূল্য (প্রতি ${product.baseUnit})`,
                `Unit Cost (per ${localizeUnitName(product.baseUnit, 'en')})`
              )}
              value={field.value}
              onChangeText={field.onChange}
              numericMode={{ allowDecimal: true }}
              keyboardType="decimal-pad"
              placeholder={digits('0.00')}
              errorText={errors.unitCostText?.message}
            />
          )}
        />
      ) : null}

      {product.trackExpiry && direction === 'in' ? (
        <View style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="batchNumber"
            render={({ field }) => (
              <AppInput
                label={bi('ব্যাচ নম্বর (ঐচ্ছিক)', 'Batch Number (Optional)')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                placeholder={bi('যেমন: B-2026-12', 'e.g. B-2026-12')}
              />
            )}
          />
          <Controller
            control={control}
            name="expiryDate"
            render={({ field }) => (
              <AppInput
                label={bi(
                  'মেয়াদ উত্তীর্ণের তারিখ (YYYY-MM-DD)',
                  'Expiry Date (YYYY-MM-DD)'
                )}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                placeholder="2027-06-30"
              />
            )}
          />
        </View>
      ) : null}

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label={bi('সমন্বয়ের কারণ', 'Reason for Adjustment')}
            value={field.value}
            onChangeText={field.onChange}
            placeholder={bi(
              'যেমন: ক্ষতিগ্রস্ত পণ্য বাদ বা হাতে পাওয়া স্টক',
              'e.g. Damaged write-off or stock count correction'
            )}
            errorText={errors.note?.message}
          />
        )}
      />

      <AppButton
        label={
          direction === 'in'
            ? bi('স্টক যোগ করুন', 'Add Stock')
            : bi('স্টক সমন্বয় করুন', 'Adjust Stock')
        }
        variant={direction === 'in' ? 'primary' : 'danger'}
        disabled={exceedsStockOut}
        loading={adjustMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function StockAdjustmentSheet({
  visible,
  product,
  onClose,
}: StockAdjustmentSheetProps) {
  const { bi } = useTranslation();
  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('স্টক সমন্বয়', 'Stock Adjustment')}
    >
      {visible && product ? (
        <StockAdjustmentFormBody
          key={product.id}
          product={product}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}
