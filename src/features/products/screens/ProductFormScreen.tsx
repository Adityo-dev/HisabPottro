import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Camera, ImagePlus, ScanBarcode, Trash2 } from 'lucide-react-native';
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
import { pickAndUploadImage } from '@/lib/api/mediaUpload';
import { useTranslation } from '@/lib/i18n';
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

export function ProductFormScreen({ mode, productId }: ProductFormScreenProps) {
  const router = useRouter();
  const { colors, radius, spacing } = useAppTheme();
  const { locale, bi, digits } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const categoriesQuery = useCategoriesQuery();
  const brandsQuery = useBrandsQuery();
  const detailQuery = useProductDetailQuery(productId ?? '');

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const [uploadedImage, setUploadedImage] = useState<{
    readonly url: string | null;
    readonly publicId: string | null;
  } | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const imageUrl =
    uploadedImage !== null
      ? uploadedImage.url
      : mode === 'edit'
        ? (detailQuery.data?.imageUrl ?? null)
        : null;
  const imagePublicId =
    uploadedImage !== null
      ? uploadedImage.publicId
      : mode === 'edit'
        ? (detailQuery.data?.imagePublicId ?? null)
        : null;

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
      baseUnit: locale === 'en' ? 'pcs' : 'পিস',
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
    { value: 'none', label: bi('কোনো ব্র্যান্ড নেই', 'No Brand') },
    ...(brandsQuery.data ?? []).map((b) => ({
      value: b.id,
      label: b.name,
    })),
  ];

  const handleGenerateBarcode = () => {
    const code = `890100${Math.floor(100000 + Math.random() * 899999)}`;
    setValue('barcode', code, { shouldValidate: true });
    showToast(bi('নতুন বারকোড তৈরি হয়েছে', 'Barcode generated'), 'info');
  };

  const handlePickImage = async () => {
    if (uploadingImage) return;
    setUploadingImage(true);
    try {
      const uploaded = await pickAndUploadImage('products');
      if (uploaded) {
        setUploadedImage({
          url: uploaded.imageUrl,
          publicId: uploaded.imagePublicId,
        });
        showToast(
          bi('পণ্যের ছবি ক্লাউডে আপলোড হয়েছে', 'Product image uploaded'),
          'success'
        );
      }
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('ছবি আপলোড করা যায়নি', 'Could not upload image'),
        'error'
      );
    } finally {
      setUploadingImage(false);
    }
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
      imageUrl,
      imagePublicId,
    };

    try {
      if (mode === 'edit' && productId) {
        await updateMutation.mutateAsync({ id: productId, input: payload });
        showToast(bi('পণ্যের তথ্য আপডেট হয়েছে', 'Product updated'), 'success');
        router.back();
      } else {
        await createMutation.mutateAsync(payload);
        showToast(
          bi('নতুন পণ্য সফলভাবে যোগ হয়েছে', 'Product added successfully'),
          'success'
        );
        router.back();
      }
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : bi('পণ্য সংরক্ষণ করা যায়নি', 'Could not save product'),
        'error'
      );
    }
  });

  if (mode === 'edit' && detailQuery.isLoading) {
    return (
      <AppScreen
        header={<AppHeader title={bi('পণ্য এডিট', 'Edit Product')} showBack />}
      >
        <LoadingState label={bi('পণ্যের তথ্য লোড হচ্ছে', 'Loading product details')} />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      header={
        <AppHeader
          title={
            mode === 'edit'
              ? bi('পণ্য এডিট করুন', 'Edit Product')
              : bi('নতুন পণ্য যোগ করুন', 'Add New Product')
          }
          showBack
        />
      }
    >
      <FormSection title={bi('পণ্যের ছবি (Cloudinary)', 'Product Image (Cloudinary)')}>
        <View style={[styles.imageRow, { gap: spacing.md }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handlePickImage()}
            style={[
              styles.imageBox,
              {
                backgroundColor: colors.surfaceRaised,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
                overflow: 'hidden',
              },
            ]}
          >
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={{ width: 88, height: 88 }}
                contentFit="cover"
              />
            ) : (
              <>
                <ImagePlus size={22} strokeWidth={1.5} color={colors.accentText} />
                <AppText variant="caption" color="secondary" align="center">
                  {uploadingImage
                    ? bi('আপলোড...', 'Uploading...')
                    : bi('ছবি নির্বাচন', 'Select Image')}
                </AppText>
              </>
            )}
          </Pressable>
          <View style={[styles.presetWrap, { gap: spacing.xs }]}>
            <AppText variant="caption" color="muted">
              {bi(
                'গ্যালারি থেকে পণ্যের ছবি বেছে নিয়ে Cloudinary-তে নিরাপদভাবে আপলোড করুন।',
                'Pick a product photo from gallery and upload securely to Cloudinary.'
              )}
            </AppText>
            <View style={[styles.presetRow, { gap: spacing.xs }]}>
              <AppButton
                label={
                  uploadingImage
                    ? bi('আপলোড হচ্ছে...', 'Uploading...')
                    : bi('ছবি আপলোড করুন', 'Upload Photo')
                }
                variant="secondary"
                size="sm"
                loading={uploadingImage}
                onPress={() => void handlePickImage()}
              />
              {imageUrl ? (
                <AppButton
                  label={bi('ছবি সরান', 'Remove')}
                  variant="ghost"
                  size="sm"
                  leftIcon={
                    <Trash2 size={14} strokeWidth={1.5} color={colors.negative} />
                  }
                  onPress={() => {
                    setUploadedImage({ url: null, publicId: null });
                  }}
                />
              ) : null}
            </View>
          </View>
        </View>
      </FormSection>

      <FormSection title={bi('মৌলিক তথ্য', 'Basic Information')}>
        <FormField
          control={control}
          name="name"
          label={bi('পণ্যের নাম', 'Product Name')}
          placeholder={bi(
            'যেমন: মিনিকেট চাল (৫ কেজি)',
            'e.g. Miniket Rice (5 kg)'
          )}
        />

        <Controller
          control={control}
          name="categoryId"
          render={({ field: { value, onChange }, fieldState: { error } }) => (
            <AppSelect
              label={bi('ক্যাটাগরি', 'Category')}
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
              label={bi('ব্র্যান্ড (ঐচ্ছিক)', 'Brand (Optional)')}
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
              label={bi('SKU কোড', 'SKU Code')}
              placeholder="GRC-001"
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="barcode"
              label={bi('বারকোড', 'Barcode')}
              placeholder="890100..."
              numericMode={{ allowDecimal: false, allowNegative: false }}
              rightSlot={
                <AppIconButton
                  accessibilityLabel={bi('বারকোড তৈরি করুন', 'Generate barcode')}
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

      <FormSection title={bi('মূল্য নির্ধারণ (৳)', 'Pricing (৳)')}>
        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="purchasePrice"
              label={bi('ক্রয়মূল্য', 'Purchase Price')}
              placeholder={digits('0.00')}
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="sellingPrice"
              label={bi('খুচরা বিক্রয়মূল্য', 'Retail Selling Price')}
              placeholder={digits('0.00')}
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        <FormField
          control={control}
          name="wholesalePrice"
          label={bi('পাইকারি মূল্য', 'Wholesale Price')}
          placeholder={digits('0.00')}
          keyboardType="decimal-pad"
          numericMode={{ allowDecimal: true, maxDecimals: 2 }}
        />
      </FormSection>

      <FormSection title={bi('ইউনিট ও স্টক', 'Units & Stock')}>
        <View style={[styles.twoCol, { gap: spacing.sm }]}>
          <View style={styles.col}>
            <FormField
              control={control}
              name="baseUnit"
              label={bi('মূল একক', 'Base Unit')}
              placeholder={bi('পিস / কেজি / বোতল', 'pcs / kg / btl')}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="minStock"
              label={bi('সতর্কতা সীমা (Min)', 'Alert Limit (Min)')}
              placeholder={digits('5')}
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
              label={bi('প্যাক একক (ঐচ্ছিক)', 'Pack Unit (Optional)')}
              placeholder={bi('ডজন / কার্টন', 'doz / ctn')}
            />
          </View>
          <View style={styles.col}>
            <FormField
              control={control}
              name="packConversionFactor"
              label={bi('১ প্যাকে কত একক', 'Units per Pack')}
              placeholder={digits('12')}
              keyboardType="decimal-pad"
              numericMode={{ allowDecimal: true, maxDecimals: 2 }}
            />
          </View>
        </View>

        {mode === 'create' ? (
          <FormField
            control={control}
            name="initialStock"
            label={bi('প্রারম্ভিক স্টক পরিমাণ', 'Initial Stock Quantity')}
            placeholder={digits('0')}
            helperText={bi(
              'স্টক মুভমেন্ট লেজারে প্রারম্ভিক জমা হিসেবে সংরক্ষিত হবে',
              'Recorded as an opening entry in the stock movement ledger'
            )}
            keyboardType="decimal-pad"
            numericMode={{ allowDecimal: true, maxDecimals: 2 }}
          />
        ) : (
          <AppCard variant="raised" padding="sm">
            <View style={[styles.noteRow, { gap: spacing.xs }]}>
              <Camera size={16} strokeWidth={1.5} color={colors.textMuted} />
              <AppText variant="caption" color="secondary" style={styles.flex}>
                {bi(
                  'স্টক পরিমাণ সরাসরি এডিট না করে ইনভেন্টরি অ্যাডজাস্টমেন্ট বা ক্রয়ের মাধ্যমে পরিবর্তন হয়।',
                  'Stock quantity is updated via Inventory Adjustment or Purchases rather than direct edits.'
                )}
              </AppText>
            </View>
          </AppCard>
        )}

        <Controller
          control={control}
          name="trackExpiry"
          render={({ field: { value, onChange } }) => (
            <AppSwitch
              label={bi('ব্যাচ ও মেয়াদ (Expiry) ট্র্যাকিং', 'Batch & Expiry Tracking')}
              description={bi(
                'ফার্মেসি-স্টাইল পণ্য বা প্যাকেট খাবারের মেয়াদ ট্র্যাক করতে চালু করুন',
                'Enable to track batch numbers and expiry dates for packaged items'
              )}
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
                label={bi('ব্যাচ নম্বর (ঐচ্ছিক)', 'Batch Number (Optional)')}
                placeholder="B-2612"
              />
            </View>
            <View style={styles.col}>
              <FormField
                control={control}
                name="expiryDate"
                label={bi('মেয়াদ (YYYY-MM-DD)', 'Expiry (YYYY-MM-DD)')}
                placeholder="2027-12-31"
              />
            </View>
          </View>
        ) : null}
      </FormSection>

      <AppButton
        label={
          mode === 'edit'
            ? bi('আপডেট সংরক্ষণ করুন', 'Save Changes')
            : bi('পণ্য সংরক্ষণ করুন', 'Save Product')
        }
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
