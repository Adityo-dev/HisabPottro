import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

export const saleCheckoutNoteSchema = z.object({
  note: z.string().trim().max(200, 'নোট ২০০ অক্ষরের মধ্যে রাখুন').optional(),
  discountText: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const n = parseBilingualNumber(val);
      return n !== null && n >= 0;
    }, 'সঠিক ডিসকাউন্ট লিখুন'),
  taxPercentText: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const n = parseBilingualNumber(val);
      return n !== null && Number.isFinite(n) && n >= 0 && n <= 100;
    }, 'ট্যাক্স ০ থেকে ১০০%-এর মধ্যে রাখুন'),
});

export const saleReturnFormSchema = z.object({
  cashRefundText: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      return parseInputToPaisa(val) >= 0;
    }, 'সঠিক পরিমাণ লিখুন'),
  refundMethod: z.enum([
    'cash',
    'bkash',
    'nagad',
    'rocket',
    'bank',
    'card',
    'other',
  ]),
  note: z
    .string()
    .trim()
    .min(2, 'রিটার্নের কারণ লিখুন')
    .max(160, 'নোট ১৬০ অক্ষরের মধ্যে রাখুন'),
});

export type SaleReturnFormValues = z.infer<typeof saleReturnFormSchema>;
