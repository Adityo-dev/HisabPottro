import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Camera, ImagePlus, ScanBarcode } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSelect,
  AppSwitch,
  AppText,
  FormField,
  FormSection,
  LoadingState,
} from '@/components';
import { useBrandsQuery } from '@/features/brands/hooks/useBrands';
import { useCategoriesQuery } from '@/features/categories/hooks/useCategories';
import { useUiStore } from '@/lib/stores/ui.store';
import { useAppTheme } from '@/lib/theme';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

import {
  useCreateProductMutation,
  useProductDetailQuery,
  useUpdateProductMutation,
} from '../hooks/useProducts';
import {
  productFormSchema,
  type ProductFormValues,
} from '../schemas/product.schema';

export interface ProductFormScreenProps {
  readonly mode: 'create' | 'edit';
  readonly productId?: string;
}

const IMAGE_PRESET_LABELS = ['সাধারণ পণ্য', 'গ্রোসারি', 'কসমেটিকস', 'ইলেকট্রনিক্স'] as const;

export function ProductFormScreen({ mode, productId }: ProductFormScreenProps) {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const categoriesQuery = useCategoriesQuery();
  const brandsQuery = useBrandsQuery();
  const detailQuery = useProductDetailQuery(productId ?? '');

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const [imageLabel, setImageLabel] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      categoryId: '',
      brandId: null,
      sku: '',
      barcode: '',
      baseUnit: 'পিস',
      packUnit: '',
      packConversionFactor: '1',
      purchasePrice: '',
      sellingPrice: '',
      wholesalePrice: '',
      minStock: '5',
      initialStock: '0',
      trackExpiry: false,
      batchNumber: '',
      expiryDate: '',
    },
  });

  useEffect(() => {
    if (mode === 'edit' && detailQuery.data) {
      const p = detailQuery.data;
      reset({
        name: p.name,
        categoryId: p.categoryId,
        brandId: p.brandId,
        sku: p.sku,
        barcode: p.barcode ?? '',
        baseUnit: p.baseUnit,
        packUnit: p.packUnit ?? '',
        packConversionFactor: String(p.packConversionFactor),
        purchasePrice: String(p.purchasePricePaisa / 100),
        sellingPrice: String(p.sellingPricePaisa / 100),
        wholesalePrice: String(p.wholesalePricePaisa / 100),
        minStock: String(p.minStock),
        initialStock: String(p.currentStock),
        trackExpiry: p.trackExpiry,
        batchNumber: '',
        expiryDate: '',
      });
    } else if (
      mode === 'create' &&
      categoriesQuery.data &&
      categoriesQuery.data.length > 0
    ) {
      setValue('categoryId', categoriesQuery.data[0]!.id);
      setValue('sku', `PRD-${String(Date.now()).slice(-4)}`);
    }
  }, [categoriesQuery.data, detailQuery.data, mode, reset, setValue]);

  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const brandOptions = [
    { value: 'none', label: 'কোনো ব্র্যান্ড নেই' },
    ...(brandsQuery.data ?? []).map((b) => ({
      value: b.id,
      label: b.name,
    })),
  ];

  const handleGenerateBarcode = () => {
    const code = `890100${Math.floor(100000 + Math.random() * 899999)}`;
    setValue('barcode', code, { shouldValidate: true });
    showToast('নতুন বারকোড তৈরি হয়েছে', 'info');
  };

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      name: values.name,
      categoryId: values.categoryId,
      brandId: values.brandId && values.brandId !== 'none' ? values.brandId : null,
      sku: values.sku,
      barcode: values.barcode || null,
      baseUnit: values.baseUnit,
      packUnit: values.packUnit || null,
      packConversionFactor: parseBilingualNumber(values.packConversionFactor) ?? 1,
      purchasePricePaisa: parseInputToPaisa(values.purchasePrice),
      sellingPricePaisa: parseInputToPaisa(values.sellingPrice),
      wholesalePricePaisa: parseInputToPaisa(values.wholesalePrice),
      minStock: parseBilingualNumber(values.minStock) ?? 0,
      trackExpiry: values.trackExpiry,
      initialStock: parseBilingualNumber(values.initialStock) ?? 0,
      batchNumber: values.batchNumber || null,
      expiryDate: values.expiryDate || null,
    };

    try {
      if (mode === 'edit' && productId) {
        await updateMutation.mutateAsync({ id: productId, input: payload });
        showToast('পণ্যের তথ্য আপডেট হয়েছে', 'success');
        router.back();
      } else {
        await createMutation.mutateAsync(payload);
        showToast('নতুন পণ্য সফলভাবে যোগ হয়েছে', 'success');
        router.back();
      }
    } catch {
      showToast('পণ্য সংরক্ষণ করা যায়নি', 'error');
    }
  });

  if (mode === 'edit' && detailQuery.isLoading) {
    return (
      <AppScreen header={<AppHeader title="পণ্য এডিট" showBack />}>
        <LoadingState label="পণ্যের তথ্য লোড হচ্ছে" />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      header={
        <AppHeader
          title={mode === 'edit' ? 'পণ্য এডিট করুন' : 'নতুন পণ্য যোগ করুন'}
          showBack
        />
      }
    >
      <FormSection title="পণ্যের ছবি (ডেমো UI)">
        <View style={[styles.imageRow, { gap: spacing.md }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setImageLabel('প্রোডাক্ট ফটো যুক্ত');
              showToast('ডেমো পণ্যের ছবি নির্বাচিত হয়েছে', 'info');
            }}
            style={[
              styles.imageBox,
              {
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
              },
            ]}
          >
            <ImagePlus size={22} strokeWidth={1.5} color={colors.accentText} />
            <AppText variant="caption" color="secondary" align="center">
              {imageLabel ?? 'ছবি নির্বাচন'}
            </AppText>
          </Pressable>
          <View style={[styles.presetWrap, { gap: spacing.xs }]}>
            <AppText variant="caption" color="muted">
              গ্যালারি বা ক্যামেরা থেকে ছবি যোগ করার ডেমো প্রিভিউ
            </AppText>
            <View style={[styles.presetRow, { gap: spacing.xs }]}>
              {IMAGE_PRESET_LABELS.map((label) => (
                <AppButton
                  key={label}
                  label={label}
                  variant={imageLabel === label ? 'primary' : 'secondary'}
                  size="sm"
                  onPress={() => setImageLabel(label)}
                />
              ))}
            </View>
          </View>
        </View>
      </FormSection>

      <FormSection title="মৌলিক তথ্য">
        <FormField
          control={control}
          name="name"
          label="পণ্যের নাম"
          placeholder="যেমন: মিনিকেট চাল (৫ কেজি)"
        />

        <Controller
          control={control}
          name="categoryId"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <AppSelect
              label="ক্যাটাগরি"
              value={value}
              options={categoryOptions}
              onChange={onChange}
              searchable
              errorText={error?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="brandId"
          render={({ field: { value, onChange } }) => (
            <AppSelect
              label="ব্র্যান্ড (ঐচ্ছিক)"
              value={value ?? 'none'}
              options={brandOptions}
              onChange={(val) => onChange(val === 'none' ? null : val)}
              searchable
            />
          )}
        />

        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="sku"
              label="SKU কোড"
              placeholder="GRC-001"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="barcode"
              label="বারকোড"
              placeholder="890100..."
              numericMode={{ allowDecimal: false, allowNegative: false }}
              rightSlot={
                <AppIconButton
                  accessibilityLabel="বারকোড তৈরি করুন"
                  variant="ghost"
                  size={32}
                  onPress={handleGenerateBarcode}
                  icon={
                    <ScanBarcode
                      size={18}
                      strokeWidth={1.5}
                      color={colors.accentText}
                    />
                  }
                />
              }
            />
          </View>
        </View>
      </FormSection>

      <FormSection title="মূল্য নির্ধারণ (৳)">
        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="purchasePrice"
              label="ক্রয়মূল্য"
              placeholder="০.০০"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="sellingPrice"
              label="খুচরা বিক্রয়মূল্য"
              placeholder="০.০০"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        <FormField
          control={control}
          name="wholesalePrice"
          label="পাইকারি মূল্য"
          placeholder="০.০০"
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />
      </FormSection>

      <FormSection title="ইউনিট ও স্টক">
        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="baseUnit"
              label="মূল একক"
              placeholder="পিস / কেজি / বোতল"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="minStock"
              label="সতর্কতা সীমা (Min)"
              placeholder="৫"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="packUnit"
              label="প্যাক একক (ঐচ্ছিক)"
              placeholder="ডজন / কার্টন"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="packConversionFactor"
              label="১ প্যাকে কত একক"
              placeholder="১২"
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        {mode === 'create' ? (
          <FormField
            control={control}
            name="initialStock"
            label="প্রারম্ভিক স্টক পরিমাণ"
            placeholder="০"
            helperText="স্টক মুভমেন্ট লেজারে প্রারম্ভিক জমা হিসেবে সংরক্ষিত হবে"
            keyboardType="decimal-pad"
            numericMode={{ allowDecimal: true, maxDecimals: 2 }}
          />
        ) : (
          <AppCard variant="raised" padding="sm">
            <View style={[styles.noteRow, { gap: spacing.xs }]}>
              <Camera size={16} strokeWidth={1.5} color={colors.textMuted} />
              <AppText variant="caption" color="secondary" style={styles.flex}>
                স্টক পরিমাণ সরাসরি এডিট না করে ইনভেন্টরি অ্যাডজাস্টমেন্ট বা ক্রয়ের মাধ্যমে পরিবর্তন হয়।
              </AppText>
            </View>
          </AppCard>
        )}

        <Controller
          control={control}
          name="trackExpiry"
          render={({ field: { value, onChange } }) => (
            <AppSwitch
              label="ব্যাচ ও মেয়াদ (Expiry) ট্র্যাকিং"
              description="ফার্মেসি-স্টাইল পণ্য বা প্যাকেট খাবারের মেয়াদ ট্র্যাক করতে চালু করুন"
              value={value}
              onValueChange={onChange}
            />
          )}
        />

        {mode === 'create' ? (
          <View style={[styles.twoCol, { gap: spacing.sm }]}>
            <View style={styles.col}>
              <FormField
                control={control}
                name="batchNumber"
                label="ব্যাচ নম্বর (ঐচ্ছিক)"
                placeholder="B-2612"
              />
            </View>
            <View style={styles.col}>
              <FormField
                control={control}
                name="expiryDate"
                label="মেয়াদ (YYYY-MM-DD)"
                placeholder="2027-12-31"
              />
            </View>
          </View>
        ) : null}
      </FormSection>

      <AppButton
        label={mode === 'edit' ? 'আপডেট সংরক্ষণ করুন' : 'পণ্য সংরক্ষণ করুন'}
        size="lg"
        loading={
          isSubmitting || createMutation.isPending || updateMutation.isPending
        }
        onPress={onSubmit}
        fullWidth
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  imageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageBox: {
    width: 88,
    height: 88,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 8,
  },
  presetWrap: {
    flex: 1,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  twoCol: {
    flexDirection: 'row',
  },
  col: {
    flex: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
});
