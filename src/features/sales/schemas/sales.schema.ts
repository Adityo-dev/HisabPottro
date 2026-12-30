import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { parseBilingualNumber } from '@/lib/utils/digits';

export const saleCheckoutNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .max(200, {
      error: () => biText('নোট ২০০ অক্ষরের মধ্যে রাখুন', 'Keep note within 200 characters'),
    })
    .optional(),
  discountText: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const n = parseBilingualNumber(val);
        return n !== null && n >= 0;
      },
      { error: () => biText('সঠিক ডিসকাউন্ট লিখুন', 'Enter a valid discount') }
    ),
  taxPercentText: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const n = parseBilingualNumber(val);
        return n !== null && Number.isFinite(n) && n >= 0 && n <= 100;
      },
      {
        error: () =>
          biText(
            'ট্যাক্স ০ থেকে ১০০%-এর মধ্যে রাখুন',
            'Tax must be between 0% and 100%'
          ),
      }
    ),
});

export const saleReturnFormSchema = z.object({
  cashRefundText: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        return parseInputToPaisa(val) >= 0;
      },
      { error: () => biText('সঠিক পরিমাণ লিখুন', 'Enter a valid amount') }
    ),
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
    .min(2, {
      error: () => biText('রিটার্নের কারণ লিখুন', 'Enter reason for return'),
    })
    .max(160, {
      error: () => biText('নোট ১৬০ অক্ষরের মধ্যে রাখুন', 'Keep note within 160 characters'),
    }),
});

export type SaleReturnFormValues = z.infer<typeof saleReturnFormSchema>;
