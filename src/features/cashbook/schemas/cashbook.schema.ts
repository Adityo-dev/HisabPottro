import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';

export const cashEntryFormSchema = z.object({
  entryType: z.enum(['CASH_IN', 'CASH_OUT', 'OPENING']),
  paymentMethod: z.enum([
    'cash',
    'bkash',
    'nagad',
    'rocket',
    'bank',
    'card',
    'other',
  ]),
  amountText: z
    .string()
    .trim()
    .refine(
      (val) => parseInputToPaisa(val) > 0,
      'টাকার পরিমাণ ০-এর বেশি হতে হবে'
    ),
  categoryLabel: z
    .string()
    .trim()
    .min(2, 'হিসাবের খাত লিখুন')
    .max(60, 'খাত ৬০ অক্ষরের মধ্যে রাখুন'),
  note: z.string().trim().max(180, 'নোট ১৮০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type CashEntryFormValues = z.infer<typeof cashEntryFormSchema>;
