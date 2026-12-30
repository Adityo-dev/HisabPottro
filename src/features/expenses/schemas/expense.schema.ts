import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';

export const expenseFormSchema = z.object({
  categoryId: z.string().trim().min(1, 'খরচের খাত নির্বাচন করুন'),
  title: z
    .string()
    .trim()
    .min(2, 'খরচের বিবরণ কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(100, 'বিবরণ ১০০ অক্ষরের মধ্যে রাখুন'),
  amountText: z
    .string()
    .trim()
    .refine(
      (val) => parseInputToPaisa(val) > 0,
      'খরচের পরিমাণ ০-এর বেশি হতে হবে'
    ),
  paymentMethod: z.enum([
    'cash',
    'bkash',
    'nagad',
    'rocket',
    'bank',
    'card',
    'other',
  ]),
  note: z.string().trim().max(180, 'নোট ১৮০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export const expenseCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'খাতের নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(60, 'নাম ৬০ অক্ষরের মধ্যে রাখুন'),
});

export type ExpenseCategoryFormValues = z.infer<
  typeof expenseCategoryFormSchema
>;
