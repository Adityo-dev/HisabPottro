import { zodResolver } from '@hookform/resolvers/zod';
import React from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AppBottomSheet, AppButton, FormField } from '@/components';
import { useTranslation } from '@/lib/i18n';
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
  const { bi } = useTranslation();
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
      showToast(bi('নতুন ভ্যারিয়েন্ট যোগ হয়েছে', 'Variant added'), 'success');
      reset();
      onClose();
    } catch {
      showToast(
        bi('ভ্যারিয়েন্ট সংরক্ষণ করা যায়নি', 'Could not save variant'),
        'error'
      );
    }
  });

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={bi('নতুন ভ্যারিয়েন্ট যোগ করুন', 'Add New Variant')}
    >
      <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
        <FormField
          control={control}
          name="name"
          label={bi('ভ্যারিয়েন্টের নাম', 'Variant Name')}
          placeholder={bi('যেমন: লাল · XL', 'e.g. Red · XL')}
        />

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField control={control} name="sku" label="SKU" />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="barcode"
              label={bi('বারকোড', 'Barcode')}
              placeholder={bi('ঐচ্ছিক', 'Optional')}
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="size"
              label={bi('সাইজ', 'Size')}
              placeholder="M / L / XL"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="color"
              label={bi('রঙ', 'Color')}
              placeholder={bi('নীল / সাদা', 'Blue / White')}
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="weight"
              label={bi('ওজন', 'Weight')}
              placeholder={bi('৫০০ গ্রাম', '500g')}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="packaging"
              label={bi('প্যাকেজিং', 'Packaging')}
              placeholder={bi('বক্স / প্যাক', 'Box / Pack')}
            />
          </View>
        </View>

        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="purchasePrice"
              label={bi('ক্রয়মূল্য (৳)', 'Purchase Price (৳)')}
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="sellingPrice"
              label={bi('বিক্রয়মূল্য (৳)', 'Selling Price (৳)')}
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        <FormField
          control={control}
          name="wholesalePrice"
          label={bi('পাইকারি মূল্য (৳)', 'Wholesale Price (৳)')}
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />

        <AppButton
          label={bi('ভ্যারিয়েন্ট সংরক্ষণ করুন', 'Save Variant')}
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
