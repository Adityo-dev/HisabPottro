import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  AppSelect,
  AppText,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import {
  useOtherShopsQuery,
  useStockTransferMutation,
} from '../hooks/useInventory';
import {
  stockTransferFormSchema,
  type StockTransferFormValues,
} from '../schemas/inventory.schema';
import type { InventoryItemSummary, ShopOption } from '../types/inventory.types';

export interface StockTransferSheetProps {
  readonly visible: boolean;
  readonly product: InventoryItemSummary | null;
  readonly onClose: () => void;
}

const TARGET_TYPE_TABS = [
  { id: 'branch_shop', label: 'অন্য শাখা' },
  { id: 'internal_location', label: 'গুদাম / কাউন্টার' },
] as const;

function StockTransferFormBody({
  product,
  otherShops,
  onClose,
}: {
  readonly product: InventoryItemSummary;
  readonly otherShops: readonly ShopOption[];
  readonly onClose: () => void;
}) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const transferMutation = useStockTransferMutation();
  const [targetType, setTargetType] = useState<'branch_shop' | 'internal_location'>(
    otherShops.length > 0 ? 'branch_shop' : 'internal_location'
  );

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<StockTransferFormValues>({
    resolver: zodResolver(stockTransferFormSchema),
    defaultValues: {
      targetType: otherShops.length > 0 ? 'branch_shop' : 'internal_location',
      targetShopId: otherShops[0]?.id ?? '',
      targetLocationLabel: otherShops[0]?.name ?? 'প্রধান গুদাম',
      unitMode: 'base',
      quantityText: '',
      note: '',
    },
  });

  const shopOptions = useMemo(
    () =>
      otherShops.map((shop) => ({
        value: shop.id,
        label: shop.name,
        subtitle: shop.address,
      })),
    [otherShops]
  );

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

  const onSubmit = async (values: StockTransferFormValues) => {
    const qty = parseBilingualNumber(values.quantityText) ?? 0;
    try {
      await transferMutation.mutateAsync({
        productId: product.id,
        targetType: values.targetType,
        targetShopId:
          values.targetType === 'branch_shop' ? values.targetShopId : null,
        targetLocationLabel: values.targetLocationLabel,
        unitMode: values.unitMode,
        quantity: qty,
        note: values.note ?? '',
      });
      showToast('স্টক ট্রান্সফার সম্পন্ন হয়েছে', 'success');
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'ট্রান্সফার করা যায়নি',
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
          উপলব্ধ স্টক: {formatQuantity(product.currentStock, product.baseUnit)}
        </AppText>
      </View>

      {otherShops.length > 0 ? (
        <AppSegmentedTabs
          options={TARGET_TYPE_TABS}
          selectedId={targetType}
          onSelect={(nextType) => {
            setTargetType(nextType);
            setValue('targetType', nextType);
            if (nextType === 'branch_shop' && otherShops[0]) {
              setValue('targetShopId', otherShops[0].id);
              setValue('targetLocationLabel', otherShops[0].name);
            } else {
              setValue('targetShopId', '');
              setValue('targetLocationLabel', 'গুদাম / ডিসপ্লে র‍্যাক');
            }
          }}
        />
      ) : null}

      {targetType === 'branch_shop' && shopOptions.length > 0 ? (
        <Controller
          control={control}
          name="targetShopId"
          render={({ field }) => (
            <AppSelect
              label="গন্তব্য শাখা"
              value={field.value}
              options={shopOptions}
              onChange={(shopId) => {
                field.onChange(shopId);
                const found = otherShops.find((s) => s.id === shopId);
                if (found) {
                  setValue('targetLocationLabel', found.name);
                }
              }}
            />
          )}
        />
      ) : (
        <Controller
          control={control}
          name="targetLocationLabel"
          render={({ field }) => (
            <AppInput
              label="গন্তব্য স্থানের নাম"
              value={field.value}
              onChangeText={field.onChange}
              placeholder="যেমন: ২য় তলা গুদাম বা শাখা কাউন্টার"
              errorText={errors.targetLocationLabel?.message}
            />
          )}
        />
      )}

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
            label="ট্রান্সফারের পরিমাণ"
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder="যেমন: ২"
            errorText={errors.quantityText?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label="নোট (ঐচ্ছিক)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder="ট্রান্সফার সংক্রান্ত মন্তব্য"
          />
        )}
      />

      <AppButton
        label="স্টক ট্রান্সফার নিশ্চিত করুন"
        loading={transferMutation.isPending}
        onPress={handleSubmit(onSubmit)}
        fullWidth
      />
    </View>
  );
}

export function StockTransferSheet({
  visible,
  product,
  onClose,
}: StockTransferSheetProps) {
  const otherShopsQuery = useOtherShopsQuery();
  const otherShops = useMemo(
    () => otherShopsQuery.data ?? [],
    [otherShopsQuery.data]
  );

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title="স্টক ট্রান্সফার">
      {visible && product ? (
        <StockTransferFormBody
          key={product.id}
          product={product}
          otherShops={otherShops}
          onClose={onClose}
        />
      ) : null}
    </AppBottomSheet>
  );
}
