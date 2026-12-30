import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

export const customerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'কাস্টমারের নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(80, 'নাম ৮০ অক্ষরের মধ্যে রাখুন'),
  phone: z
    .string()
    .trim()
    .refine((val) => {
      const en = normalizeDigitsToEnglish(val).replace(/\s+/g, '');
      return /^01[3-9]\d{8}$/.test(en) || (en.length >= 6 && en.length <= 15);
    }, 'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)'),
  address: z
    .string()
    .trim()
    .min(2, 'ঠিকানা বা এলাকার নাম লিখুন')
    .max(120, 'ঠিকানা ১২০ অক্ষরের মধ্যে রাখুন'),
  notes: z.string().trim().max(200, 'নোট ২০০ অক্ষরের মধ্যে রাখুন').optional(),
  openingDueText: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      return parseInputToPaisa(val) >= 0;
    }, 'সঠিক পরিমাণ লিখুন')
    .optional(),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

export const dueCollectionFormSchema = z.object({
  method: z.enum(['cash', 'bkash', 'nagad', 'rocket', 'bank', 'card', 'other']),
  amountText: z
    .string()
    .trim()
    .refine((val) => parseInputToPaisa(val) > 0, 'আদায়ের পরিমাণ ০-এর বেশি হতে হবে'),
  note: z.string().trim().max(160, 'নোট ১৬০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type DueCollectionFormValues = z.infer<typeof dueCollectionFormSchema>;

export const addDueFormSchema = z.object({
  amountText: z
    .string()
    .trim()
    .refine((val) => parseInputToPaisa(val) > 0, 'বাকির পরিমাণ ০-এর বেশি হতে হবে'),
  note: z.string().trim().max(160, 'বিবরণ ১৬০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type AddDueFormValues = z.infer<typeof addDueFormSchema>;
