import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppSelect,
  AppText,
  FormField,
} from '@/components';
import { useTranslation } from '@/lib/i18n';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

import { useBulkPriceUpdateMutation } from '../hooks/useProducts';
import {
  bulkPriceFormSchema,
  type BulkPriceFormValues,
} from '../schemas/product.schema';
import type {
  BulkPriceAdjustmentMode,
  BulkPriceTargetField,
} from '../types/product.types';

export interface BulkPriceSheetProps {
  readonly visible: boolean;
  readonly selectedIds: readonly string[];
  readonly onClose: () => void;
  readonly onCompleted: () => void;
}

export function BulkPriceSheet({
  visible,
  selectedIds,
  onClose,
  onCompleted,
}: BulkPriceSheetProps) {
  const { spacing } = useAppTheme();
  const { t, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const mutation = useBulkPriceUpdateMutation();

  const targetOptions = useMemo<{ value: BulkPriceTargetField; label: string }[]>(
    () => [
      { value: 'selling_price_paisa', label: bi('বিক্রয়মূল্য', 'Selling Price') },
      { value: 'wholesale_price_paisa', label: bi('পাইকারি মূল্য', 'Wholesale Price') },
      { value: 'purchase_price_paisa', label: bi('ক্রয়মূল্য', 'Purchase Price') },
    ],
    [bi]
  );

  const modeOptions = useMemo<{ value: BulkPriceAdjustmentMode; label: string }[]>(
    () => [
      { value: 'percent_increase', label: bi('শতাংশ (%) বাড়ান', 'Increase (%)') },
      { value: 'percent_decrease', label: bi('শতাংশ (%) কমান', 'Decrease (%)') },
      {
        value: 'fixed_increase',
        label: bi('নির্দিষ্ট টাকা (৳) বাড়ান', 'Increase Fixed (৳)'),
      },
      {
        value: 'fixed_decrease',
        label: bi('নির্দিষ্ট টাকা (৳) কমান', 'Decrease Fixed (৳)'),
      },
    ],
    [bi]
  );

  const [targetField, setTargetField] =
    useState<BulkPriceTargetField>('selling_price_paisa');
  const [mode, setMode] =
    useState<BulkPriceAdjustmentMode>('percent_increase');

  const { control, handleSubmit, reset } = useForm<BulkPriceFormValues>({
    resolver: zodResolver(bulkPriceFormSchema),
    defaultValues: { value: '' },
  });

  const isPercent = mode === 'percent_increase' || mode === 'percent_decrease';

  const onSubmit = handleSubmit(async (form) => {
    const numericValue = isPercent
      ? (parseBilingualNumber(form.value) ?? 0)
      : parseInputToPaisa(form.value);

    if (numericValue <= 0) {
      showToast(bi('সঠিক ধনাত্মক মান দিন', 'Enter a positive value'), 'error');
      return;
    }

    try {
      const updated = await mutation.mutateAsync({
        productIds: selectedIds,
        targetField,
        mode,
        value: numericValue,
      });
      showToast(
        bi(
          `${digits(updated)}টি পণ্যের দাম আপডেট হয়েছে`,
          `Updated prices for ${digits(updated)} products`
        ),
        'success'
      );
      reset({ value: '' });
      onCompleted();
    } catch {
      showToast(bi('দাম আপডেট করা যায়নি', 'Could not update prices'), 'error');
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('বাল্ক মূল্য পরিবর্তন', 'Bulk Price Update')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppText variant="secondary" color="secondary">
          {bi(
            `নির্বাচিত ${digits(selectedIds.length)}টি পণ্যের দাম একসাথে পরিবর্তন করুন।`,
            `Update prices for ${digits(selectedIds.length)} selected products.`
          )}
        </AppText>

        <AppSelect
          label={bi('কোন দাম পরিবর্তন হবে', 'Target Price Field')}
          value={targetField}
          options={targetOptions}
          onChange={setTargetField}
        />

        <AppSelect
          label={bi('পরিবর্তনের ধরন', 'Adjustment Mode')}
          value={mode}
          options={modeOptions}
          onChange={setMode}
        />

        <FormField
          control={control}
          name="value"
          label={
            isPercent
              ? bi('শতাংশ (%)', 'Percentage (%)')
              : bi('টাকার পরিমাণ (৳)', 'Amount (৳)')
          }
          placeholder={
            isPercent ? bi('যেমন: ৫', 'e.g. 5') : bi('যেমন: ১০.০০', 'e.g. 10.00')
          }
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />

        <View style={[styles.actions, { gap: spacing.sm }]}>
          <View style={styles.btn}>
            <AppButton
              label={t('common.cancel')}
              variant="secondary"
              onPress={onClose}
              fullWidth
            />
          </View>
          <View style={styles.btn}>
            <AppButton
              label={bi('দাম আপডেট করুন', 'Update Prices')}
              loading={mutation.isPending}
              onPress={onSubmit}
              fullWidth
            />
          </View>
        </View>
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
  },
  btn: {
    flex: 1,
  },
});
