import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppBottomSheet,
  AppButton,
  AppSelect,
  AppText,
  FormField,
} from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber, toBengaliDigits } from '@/lib/utils/digits';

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

const TARGET_OPTIONS: { value: BulkPriceTargetField; label: string }[] = [
  { value: 'selling_price_paisa', label: 'বিক্রয়মূল্য' },
  { value: 'wholesale_price_paisa', label: 'পাইকারি মূল্য' },
  { value: 'purchase_price_paisa', label: 'ক্রয়মূল্য' },
];

const MODE_OPTIONS: { value: BulkPriceAdjustmentMode; label: string }[] = [
  { value: 'percent_increase', label: 'শতাংশ (%) বাড়ান' },
  { value: 'percent_decrease', label: 'শতাংশ (%) কমান' },
  { value: 'fixed_increase', label: 'নির্দিষ্ট টাকা (৳) বাড়ান' },
  { value: 'fixed_decrease', label: 'নির্দিষ্ট টাকা (৳) কমান' },
];

export function BulkPriceSheet({
  visible,
  selectedIds,
  onClose,
  onCompleted,
}: BulkPriceSheetProps) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const mutation = useBulkPriceUpdateMutation();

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
      showToast('সঠিক ধনাত্মক মান দিন', 'error');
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
        `${toBengaliDigits(updated)}টি পণ্যের দাম আপডেট হয়েছে`,
        'success'
      );
      reset({ value: '' });
      onCompleted();
    } catch {
      showToast('দাম আপডেট করা যায়নি', 'error');
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="বাল্ক মূল্য পরিবর্তন"
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <AppText variant="secondary" color="secondary">
          নির্বাচিত {toBengaliDigits(selectedIds.length)}টি পণ্যের দাম একসাথে পরিবর্তন করুন।
        </AppText>

        <AppSelect
          label="কোন দাম পরিবর্তন হবে"
          value={targetField}
          options={TARGET_OPTIONS}
          onChange={setTargetField}
        />

        <AppSelect
          label="পরিবর্তনের ধরন"
          value={mode}
          options={MODE_OPTIONS}
          onChange={setMode}
        />

        <FormField
          control={control}
          name="value"
          label={isPercent ? 'শতাংশ (%)' : 'টাকার পরিমাণ (৳)'}
          placeholder={isPercent ? 'যেমন: ৫' : 'যেমন: ১০.০০'}
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />

        <View style={[styles.actions, { gap: spacing.sm }]}>
          <View style={styles.btn}>
            <AppButton
              label="বাতিল"
              variant="secondary"
              onPress={onClose}
              fullWidth
            />
          </View>
          <View style={styles.btn}>
            <AppButton
              label="দাম আপডেট করুন"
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
