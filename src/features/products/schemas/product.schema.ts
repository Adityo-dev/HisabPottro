import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

const positiveMoneyString = (labelBn: string, labelEn: string) =>
  z
    .string()
    .trim()
    .min(1, {
      error: () => biText(`${labelBn} লিখুন`, `Enter ${labelEn}`),
    })
    .refine((val) => parseInputToPaisa(val) >= 0, {
      error: () => biText(`সঠিক ${labelBn} দিন`, `Enter valid ${labelEn}`),
    });

const nonNegativeNumberString = (labelBn: string, labelEn: string) =>
  z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = parseBilingualNumber(val);
        return n !== null && n >= 0;
      },
      {
        error: () => biText(`সঠিক ${labelBn} দিন`, `Enter valid ${labelEn}`),
      }
    );

export const productFormSchema = z.object({
  name: z.string().trim().min(2, {
    error: () =>
      biText(
        'পণ্যের নাম কমপক্ষে ২ অক্ষরের হতে হবে',
        'Product name must be at least 2 characters'
      ),
  }),
  categoryId: z.string().trim().min(1, {
    error: () => biText('ক্যাটাগরি নির্বাচন করুন', 'Select a category'),
  }),
  brandId: z.string().nullable(),
  sku: z.string().trim().min(1, {
    error: () => biText('SKU কোড লিখুন', 'Enter SKU code'),
  }),
  barcode: z.string().trim(),
  baseUnit: z.string().trim().min(1, {
    error: () =>
      biText('মূল একক লিখুন (যেমন পিস, কেজি)', 'Enter base unit (e.g. pcs, kg)'),
  }),
  packUnit: z.string().trim(),
  packConversionFactor: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = parseBilingualNumber(val);
        return n !== null && n >= 1;
      },
      {
        error: () =>
          biText(
            'রূপান্তর গুণিতক কমপক্ষে ১ হতে হবে',
            'Conversion factor must be at least 1'
          ),
      }
    ),
  purchasePrice: positiveMoneyString('ক্রয়মূল্য', 'purchase price'),
  sellingPrice: positiveMoneyString('বিক্রয়মূল্য', 'selling price'),
  wholesalePrice: positiveMoneyString('পাইকারি মূল্য', 'wholesale price'),
  minStock: nonNegativeNumberString('ন্যূনতম স্টক', 'minimum stock'),
  initialStock: nonNegativeNumberString('প্রারম্ভিক স্টক', 'initial stock'),
  trackExpiry: z.boolean(),
  batchNumber: z.string().trim(),
  expiryDate: z.string().trim(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const variantFormSchema = z.object({
  name: z.string().trim().min(1, {
    error: () => biText('ভ্যারিয়েন্টের নাম লিখুন', 'Enter variant name'),
  }),
  sku: z.string().trim().min(1, {
    error: () => biText('SKU লিখুন', 'Enter SKU'),
  }),
  barcode: z.string().trim(),
  size: z.string().trim(),
  color: z.string().trim(),
  weight: z.string().trim(),
  packaging: z.string().trim(),
  purchasePrice: positiveMoneyString('ক্রয়মূল্য', 'purchase price'),
  sellingPrice: positiveMoneyString('বিক্রয়মূল্য', 'selling price'),
  wholesalePrice: positiveMoneyString('পাইকারি মূল্য', 'wholesale price'),
});

export type VariantFormValues = z.infer<typeof variantFormSchema>;

export const bulkPriceFormSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, { error: () => biText('মান লিখুন', 'Enter a value') })
    .refine(
      (val) => {
        const n = parseBilingualNumber(val);
        return n !== null && n > 0;
      },
      {
        error: () =>
          biText('০-এর চেয়ে বড় মান দিন', 'Enter a value greater than 0'),
      }
    ),
});

export type BulkPriceFormValues = z.infer<typeof bulkPriceFormSchema>;
