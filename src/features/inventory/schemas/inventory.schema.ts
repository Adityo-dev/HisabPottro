import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

export const stockAdjustmentFormSchema = z.object({
  direction: z.enum(['in', 'out']),
  unitMode: z.enum(['base', 'pack']),
  quantityText: z
    .string()
    .trim()
    .refine(
      (val) => {
        const n = parseBilingualNumber(val);
        return n !== null && Number.isFinite(n) && n > 0;
      },
      {
        error: () =>
          biText(
            'সঠিক পরিমাণ (০-এর বেশি) লিখুন',
            'Enter a valid quantity (> 0)'
          ),
      }
    ),
  unitCostText: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (val === '') return true;
        return parseInputToPaisa(val) >= 0;
      },
      { error: () => biText('সঠিক মূল্য লিখুন', 'Enter a valid unit cost') }
    ),
  batchNumber: z
    .string()
    .trim()
    .max(40, {
      error: () => biText('ব্যাচ নম্বর খুব বড়', 'Batch number is too long'),
    })
    .optional(),
  expiryDate: z
    .string()
    .trim()
    .max(20, {
      error: () => biText('সঠিক তারিখ লিখুন', 'Enter a valid date'),
    })
    .optional(),
  note: z
    .string()
    .trim()
    .min(2, {
      error: () => biText('কারণ বা নোট লিখুন', 'Enter reason or note'),
    })
    .max(180, {
      error: () => biText('নোট ১৮০ অক্ষরের মধ্যে রাখুন', 'Keep note within 180 characters'),
    }),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentFormSchema>;

export const stockTransferFormSchema = z.object({
  targetType: z.enum(['branch_shop', 'internal_location']),
  targetShopId: z.string().optional(),
  targetLocationLabel: z
    .string()
    .trim()
    .min(2, {
      error: () => biText('গন্তব্যের নাম লিখুন', 'Enter destination name'),
    })
    .max(80, {
      error: () => biText('নাম ৮০ অক্ষরের মধ্যে রাখুন', 'Keep name within 80 characters'),
    }),
  unitMode: z.enum(['base', 'pack']),
  quantityText: z
    .string()
    .trim()
    .refine(
      (val) => {
        const n = parseBilingualNumber(val);
        return n !== null && Number.isFinite(n) && n > 0;
      },
      {
        error: () =>
          biText(
            'সঠিক পরিমাণ (০-এর বেশি) লিখুন',
            'Enter a valid quantity (> 0)'
          ),
      }
    ),
  note: z
    .string()
    .trim()
    .max(180, {
      error: () => biText('নোট ১৮০ অক্ষরের মধ্যে রাখুন', 'Keep note within 180 characters'),
    })
    .optional(),
});

export type StockTransferFormValues = z.infer<typeof stockTransferFormSchema>;
