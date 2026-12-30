import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';

export const purchaseReturnFormSchema = z.object({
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

export type PurchaseReturnFormValues = z.infer<typeof purchaseReturnFormSchema>;
