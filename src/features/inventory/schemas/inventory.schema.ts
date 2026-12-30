import { z } from 'zod';

import { parseBilingualNumber } from '@/lib/utils/digits';
import { parseInputToPaisa } from '@/lib/utils/currency';

export const stockAdjustmentFormSchema = z.object({
  direction: z.enum(['in', 'out']),
  unitMode: z.enum(['base', 'pack']),
  quantityText: z
    .string()
    .trim()
    .refine((val) => {
      const n = parseBilingualNumber(val);
      return n !== null && Number.isFinite(n) && n > 0;
    }, 'সঠিক পরিমাণ (০-এর বেশি) লিখুন'),
  unitCostText: z
    .string()
    .trim()
    .refine((val) => {
      if (val === '') return true;
      return parseInputToPaisa(val) >= 0;
    }, 'সঠিক মূল্য লিখুন'),
  batchNumber: z.string().trim().max(40, 'ব্যাচ নম্বর খুব বড়').optional(),
  expiryDate: z.string().trim().max(20, 'সঠিক তারিখ লিখুন').optional(),
  note: z
    .string()
    .trim()
    .min(2, 'কারণ বা নোট লিখুন')
    .max(180, 'নোট ১৮০ অক্ষরের মধ্যে রাখুন'),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentFormSchema>;

export const stockTransferFormSchema = z.object({
  targetType: z.enum(['branch_shop', 'internal_location']),
  targetShopId: z.string().optional(),
  targetLocationLabel: z
    .string()
    .trim()
    .min(2, 'গন্তব্যের নাম লিখুন')
    .max(80, 'নাম ৮০ অক্ষরের মধ্যে রাখুন'),
  unitMode: z.enum(['base', 'pack']),
  quantityText: z
    .string()
    .trim()
    .refine((val) => {
      const n = parseBilingualNumber(val);
      return n !== null && Number.isFinite(n) && n > 0;
    }, 'সঠিক পরিমাণ (০-এর বেশি) লিখুন'),
  note: z.string().trim().max(180, 'নোট ১৮০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type StockTransferFormValues = z.infer<typeof stockTransferFormSchema>;
