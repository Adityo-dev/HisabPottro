import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AppBottomSheet, AppButton, FormField } from '@/components';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';

import { useAddVariantMutation } from '../hooks/useProducts';
import {
  variantFormSchema,
  type VariantFormValues,
} from '../schemas/product.schema';

export interface AddVariantSheetProps {
  readonly visible: boolean;
  readonly productId: string;
  readonly baseSku: string;
  readonly defaultPurchasePaisa: number;
  readonly defaultSellingPaisa: number;
  readonly defaultWholesalePaisa: number;
  readonly onClose: () => void;
}

export function AddVariantSheet({
  visible,
  productId,
  baseSku,
  defaultPurchasePaisa,
  defaultSellingPaisa,
  defaultWholesalePaisa,
  onClose,
}: AddVariantSheetProps) {
  const { spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);
  const addMutation = useAddVariantMutation(productId);

  const { control, handleSubmit, reset } = useForm<VariantFormValues>({
    resolver: zodResolver(variantFormSchema),
    defaultValues: {
      name: '',
      sku: `${baseSku}-V1`,
      barcode: '',
      size: '',
      color: '',
      weight: '',
      packaging: '',
      purchasePrice: String(defaultPurchasePaisa / 100),
      sellingPrice: String(defaultSellingPaisa / 100),
      wholesalePrice: String(defaultWholesalePaisa / 100),
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await addMutation.mutateAsync({
        name: values.name,
        sku: values.sku,
        barcode: values.barcode || null,
        size: values.size || null,
        color: values.color || null,
        weight: values.weight || null,
        packaging: values.packaging || null,
        purchasePricePaisa: parseInputToPaisa(values.purchasePrice),
        sellingPricePaisa: parseInputToPaisa(values.sellingPrice),
        wholesalePricePaisa: parseInputToPaisa(values.wholesalePrice),
      });
      showToast('নতুন ভ্যারিয়েন্ট যোগ হয়েছে', 'success');
      reset();
      onClose();
    } catch {
      showToast('ভ্যারিয়েন্ট সংরক্ষণ করা যায়নি', 'error');
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="নতুন ভ্যারিয়েন্ট যোগ করুন"
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <FormField
          control={control}
          name="name"
          label="ভ্যারিয়েন্টের নাম"
          placeholder="যেমন: লাল · XL"
        />

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField control={control} name="sku" label="SKU" />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="barcode"
              label="বারকোড"
              placeholder="ঐচ্ছিক"
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="size"
              label="সাইজ"
              placeholder="M / L / XL"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="color"
              label="রঙ"
              placeholder="নীল / সাদা"
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="weight"
              label="ওজন"
              placeholder="৫০০ গ্রাম"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="packaging"
              label="প্যাকেজিং"
              placeholder="বক্স / প্যাক"
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="purchasePrice"
              label="ক্রয়মূল্য (৳)"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="sellingPrice"
              label="বিক্রয়মূল্য (৳)"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        <FormField
          control={control}
          name="wholesalePrice"
          label="পাইকারি মূল্য (৳)"
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />

        <AppButton
          label="ভ্যারিয়েন্ট সংরক্ষণ করুন"
          loading={addMutation.isPending}
          onPress={onSubmit}
          fullWidth
        />
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  col: {
    flex: 1,
  },
});
