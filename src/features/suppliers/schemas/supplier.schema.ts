import { z } from 'zod';

import { parseInputToPaisa } from '@/lib/utils/currency';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

export const supplierFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'সাপ্লায়ারের নাম কমপক্ষে ২ অক্ষরের হতে হবে')
    .max(80, 'নাম ৮০ অক্ষরের মধ্যে রাখুন'),
  companyName: z
    .string()
    .trim()
    .min(2, 'প্রতিষ্ঠানের নাম লিখুন')
    .max(100, 'প্রতিষ্ঠানের নাম ১০০ অক্ষরের মধ্যে রাখুন'),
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
  openingPayableText: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      return parseInputToPaisa(val) >= 0;
    }, 'সঠিক পরিমাণ লিখুন')
    .optional(),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export const supplierPaymentFormSchema = z.object({
  method: z.enum(['cash', 'bkash', 'nagad', 'rocket', 'bank', 'card', 'other']),
  amountText: z
    .string()
    .trim()
    .refine(
      (val) => parseInputToPaisa(val) > 0,
      'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে'
    ),
  note: z.string().trim().max(160, 'নোট ১৬০ অক্ষরের মধ্যে রাখুন').optional(),
});

export type SupplierPaymentFormValues = z.infer<typeof supplierPaymentFormSchema>;
