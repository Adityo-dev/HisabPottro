import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

const positiveMoneyString = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} লিখুন`)
    .refine((val) => parseInputToPaisa(val) >= 0, {
      message: `সঠিক ${label} দিন`,
    });

const nonNegativeNumberString = (label: string) =>
  z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        const n = parseBilingualNumber(val);
        return n !== null && n >= 0;
      },
      { message: `সঠিক ${label} দিন` }
    );

export const productFormSchema = z.object({
  name: z.string().trim().min(2, 'পণ্যের নাম কমপক্ষে ২ অক্ষরের হতে হবে'),
  categoryId: z.string().trim().min(1, 'ক্যাটাগরি নির্বাচন করুন'),
  brandId: z.string().nullable(),
  sku: z.string().trim().min(1, 'SKU কোড লিখুন'),
  barcode: z.string().trim(),
  baseUnit: z.string().trim().min(1, 'মূল একক লিখুন (যেমন পিস, কেজি)'),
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
      { message: 'রূপান্তর গুণিতক কমপক্ষে ১ হতে হবে' }
    ),
  purchasePrice: positiveMoneyString('ক্রয়মূল্য'),
  sellingPrice: positiveMoneyString('বিক্রয়মূল্য'),
  wholesalePrice: positiveMoneyString('পাইকারি মূল্য'),
  minStock: nonNegativeNumberString('ন্যূনতম স্টক'),
  initialStock: nonNegativeNumberString('প্রারম্ভিক স্টক'),
  trackExpiry: z.boolean(),
  batchNumber: z.string().trim(),
  expiryDate: z.string().trim(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const variantFormSchema = z.object({
  name: z.string().trim().min(1, 'ভ্যারিয়েন্টের নাম লিখুন'),
  sku: z.string().trim().min(1, 'SKU লিখুন'),
  barcode: z.string().trim(),
  size: z.string().trim(),
  color: z.string().trim(),
  weight: z.string().trim(),
  packaging: z.string().trim(),
  purchasePrice: positiveMoneyString('ক্রয়মূল্য'),
  sellingPrice: positiveMoneyString('বিক্রয়মূল্য'),
  wholesalePrice: positiveMoneyString('পাইকারি মূল্য'),
});

export type VariantFormValues = z.infer<typeof variantFormSchema>;

export const bulkPriceFormSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, 'মান লিখুন')
    .refine(
      (val) => {
        const n = parseBilingualNumber(val);
        return n !== null && n > 0;
      },
      { message: '০-এর চেয়ে বড় মান দিন' }
    ),
});

export type BulkPriceFormValues = z.infer<typeof bulkPriceFormSchema>;
