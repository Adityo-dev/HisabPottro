import { z } from 'zod';

import { biText } from '@/lib/i18n';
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
    .refine((val) => parseInputToPaisa(val) > 0, {
      error: () =>
        biText('টাকার পরিমাণ ০-এর বেশি হতে হবে', 'Amount must be greater than 0'),
    }),
  categoryLabel: z
    .string()
    .trim()
    .min(2, {
      error: () => biText('হিসাবের খাত লিখুন', 'Enter account category'),
    })
    .max(60, {
      error: () => biText('খাত ৬০ অক্ষরের মধ্যে রাখুন', 'Keep category within 60 characters'),
    }),
  note: z
    .string()
    .trim()
    .max(180, {
      error: () => biText('নোট ১৮০ অক্ষরের মধ্যে রাখুন', 'Keep note within 180 characters'),
    })
    .optional(),
});

export type CashEntryFormValues = z.infer<typeof cashEntryFormSchema>;
