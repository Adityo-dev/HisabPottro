import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';

export const purchaseReturnFormSchema = z.object({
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

export type PurchaseReturnFormValues = z.infer<typeof purchaseReturnFormSchema>;
