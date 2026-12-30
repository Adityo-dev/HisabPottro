import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  AppText,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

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

const DIRECTION_TABS = [
  { id: 'in', label: 'স্টক বাড়ান (+)' },
  { id: 'out', label: 'স্টক কমান (-)' },
] as const;

function StockAdjustmentFormBody({
  product,
  onClose,
}: {
  readonly product: InventoryItemSummary;
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const adjustMutation = useStockAdjustmentMutation();
  const [direction, setDirection] = useState<'in' | 'out'>('in');

  const {
    control,
    handleSubmit,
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

  const unitTabs =
    product.packUnit && product.packConversionFactor > 1
      ? [
          { id: 'base' as const, label: product.baseUnit },
          {
            id: 'pack' as const,
            label: `${product.packUnit} (${product.packConversionFactor} ${product.baseUnit})`,
          },
        ]
      : null;

  const onSubmit = async (values: StockAdjustmentFormValues) => {
    const qty = parseBilingualNumber(values.quantityText) ?? 0;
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
      showToast('স্টক সফলভাবে সমন্বয় হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'স্টক সমন্বয় করা যায়নি',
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
          বর্তমান স্টক: {formatQuantity(product.currentStock, product.baseUnit)}
        </AppText>
      </View>

      <AppSegmentedTabs
        options={DIRECTION_TABS}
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
            label="পরিমাণ"
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder="যেমন: ৫"
            errorText={errors.quantityText?.message}
          />
        )}
      />

      {direction === 'in' ? (
        <Controller
          control={control}
          name="unitCostText"
          render={({ field }) => (
            <AppInput
              label={`একক ক্রয়মূল্য (প্রতি ${product.baseUnit})`}
              value={field.value}
              onChangeText={field.onChange}
              numericMode={{ allowDecimal: true }}
              keyboardType="decimal-pad"
              placeholder="০.০০"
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
                label="ব্যাচ নম্বর (ঐচ্ছিক)"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                placeholder="যেমন: B-2026-12"
              />
            )}
          />
          <Controller
            control={control}
            name="expiryDate"
            render={({ field }) => (
              <AppInput
                label="মেয়াদ উত্তীর্ণের তারিখ (YYYY-MM-DD)"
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
            label="সমন্বয়ের কারণ"
            value={field.value}
            onChangeText={field.onChange}
            placeholder="যেমন: ক্ষতিগ্রস্ত পণ্য বাদ বা হাতে পাওয়া স্টক"
            errorText={errors.note?.message}
          />
        )}
      />

      <AppButton
        label={direction === 'in' ? 'স্টক যোগ করুন' : 'স্টক সমন্বয় করুন'}
        variant={direction === 'in' ? 'primary' : 'danger'}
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
  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="স্টক সমন্বয়">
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
