import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppInput,
  AppSegmentedTabs,
  AppSelect,
  AppText,
} from '@/components';
import { useShopCheckoutSettingsQuery } from '@/features/sales/hooks/useSales';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseBilingualNumber } from '@/lib/utils/digits';
import { formatQuantity, localizeUnitName } from '@/lib/utils/number';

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
  const { locale, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const settingsQuery = useShopCheckoutSettingsQuery();
  const allowNegativeStock = settingsQuery.data?.allowNegativeStock ?? false;
  const transferMutation = useStockTransferMutation();
  const [targetType, setTargetType] = useState<'branch_shop' | 'internal_location'>(
    otherShops.length > 0 ? 'branch_shop' : 'internal_location'
  );

  const targetTypeTabs = useMemo(
    () => [
      { id: 'branch_shop' as const, label: bi('অন্য শাখা', 'Other Branch') },
      {
        id: 'internal_location' as const,
        label: bi('গুদাম / কাউন্টার', 'Warehouse / Counter'),
      },
    ],
    [bi]
  );

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<StockTransferFormValues>({
    resolver: zodResolver(stockTransferFormSchema),
    defaultValues: {
      targetType: otherShops.length > 0 ? 'branch_shop' : 'internal_location',
      targetShopId: otherShops[0]?.id ?? '',
      targetLocationLabel:
        otherShops[0]?.name ?? bi('প্রধান গুদাম', 'Main Warehouse'),
      unitMode: 'base',
      quantityText: '',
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
  const exceedsAvailable =
    !allowNegativeStock && enteredBaseQty > product.currentStock;
  const transferQtyError = exceedsAvailable
    ? bi(
        `বর্তমান স্টক ${formatQuantity(product.currentStock, product.baseUnit)}-এর বেশি ট্রান্সফার করা যাবে না`,
        `Cannot transfer more than available stock (${formatQuantity(product.currentStock, product.baseUnit)})`
      )
    : errors.quantityText?.message;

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

  const onSubmit = async (values: StockTransferFormValues) => {
    const qty = parseBilingualNumber(values.quantityText) ?? 0;
    const submitFactor =
      values.unitMode === 'pack'
        ? Math.max(1, product.packConversionFactor)
        : 1;
    if (!allowNegativeStock && qty * submitFactor > product.currentStock) {
      setError('quantityText', {
        message: bi(
          `বর্তমান স্টক ${formatQuantity(product.currentStock, product.baseUnit)}-এর বেশি ট্রান্সফার করা যাবে না`,
          `Cannot transfer more than available stock (${formatQuantity(product.currentStock, product.baseUnit)})`
        ),
      });
      return;
    }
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
      showToast(
        bi('স্টক ট্রান্সফার সম্পন্ন হয়েছে', 'Stock transfer completed'),
        'success'
      );
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('ট্রান্সফার করা যায়নি', 'Could not transfer stock'),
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
          {bi('উপলব্ধ স্টক:', 'Available Stock:')}{' '}
          {formatQuantity(product.currentStock, product.baseUnit)}
        </AppText>
      </View>

      {otherShops.length > 0 ? (
        <AppSegmentedTabs
          options={targetTypeTabs}
          selectedId={targetType}
          onSelect={(nextType) => {
            setTargetType(nextType);
            setValue('targetType', nextType);
            if (nextType === 'branch_shop' && otherShops[0]) {
              setValue('targetShopId', otherShops[0].id);
              setValue('targetLocationLabel', otherShops[0].name);
            } else {
              setValue('targetShopId', '');
              setValue(
                'targetLocationLabel',
                bi('গুদাম / ডিসপ্লে র‍্যাক', 'Warehouse / Display Rack')
              );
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
              label={bi('গন্তব্য শাখা', 'Destination Branch')}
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
              label={bi('গন্তব্য স্থানের নাম', 'Destination Location')}
              value={field.value}
              onChangeText={field.onChange}
              placeholder={bi(
                'যেমন: ২য় তলা গুদাম বা শাখা কাউন্টার',
                'e.g. 2nd Floor Store or Counter'
              )}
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
            label={bi('ট্রান্সফারের পরিমাণ', 'Transfer Quantity')}
            value={field.value}
            onChangeText={field.onChange}
            numericMode={{ allowDecimal: true }}
            keyboardType="decimal-pad"
            placeholder={bi('যেমন: ২', 'e.g. 2')}
            errorText={transferQtyError}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <AppInput
            label={bi('নোট (ঐচ্ছিক)', 'Note (Optional)')}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            placeholder={bi('ট্রান্সফার সংক্রান্ত মন্তব্য', 'Transfer note')}
          />
        )}
      />

      <AppButton
        label={bi('স্টক ট্রান্সফার নিশ্চিত করুন', 'Confirm Stock Transfer')}
        disabled={exceedsAvailable}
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
  const { bi } = useTranslation();
  const otherShopsQuery = useOtherShopsQuery();
  const otherShops = useMemo(
    () => otherShopsQuery.data ?? [],
    [otherShopsQuery.data]
  );

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('স্টক ট্রান্সফার', 'Stock Transfer')}
    >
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
