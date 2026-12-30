import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';

export const expenseFormSchema = z.object({
  categoryId: z.string().trim().min(1, {
    error: () => biText('খরচের খাত নির্বাচন করুন', 'Select an expense category'),
  }),
  title: z
    .string()
    .trim()
    .min(2, {
      error: () =>
        biText(
          'খরচের বিবরণ কমপক্ষে ২ অক্ষরের হতে হবে',
          'Expense description must be at least 2 characters'
        ),
    })
    .max(100, {
      error: () =>
        biText(
          'বিবরণ ১০০ অক্ষরের মধ্যে রাখুন',
          'Keep description within 100 characters'
        ),
    }),
  amountText: z
    .string()
    .trim()
    .refine((val) => parseInputToPaisa(val) > 0, {
      error: () =>
        biText(
          'খরচের পরিমাণ ০-এর বেশি হতে হবে',
          'Expense amount must be greater than 0'
        ),
    }),
  paymentMethod: z.enum([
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
    .max(180, {
      error: () => biText('নোট ১৮০ অক্ষরের মধ্যে রাখুন', 'Keep note within 180 characters'),
    })
    .optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export const expenseCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, {
      error: () =>
        biText(
          'খাতের নাম কমপক্ষে ২ অক্ষরের হতে হবে',
          'Category name must be at least 2 characters'
        ),
    })
    .max(60, {
      error: () => biText('নাম ৬০ অক্ষরের মধ্যে রাখুন', 'Keep name within 60 characters'),
    }),
});

export type ExpenseCategoryFormValues = z.infer<
  typeof expenseCategoryFormSchema
>;
