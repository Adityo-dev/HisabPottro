import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { parseInputToPaisa } from '@/lib/utils/currency';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

export const supplierFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, {
      error: () =>
        biText(
          'সাপ্লায়ারের নাম কমপক্ষে ২ অক্ষরের হতে হবে',
          'Supplier name must be at least 2 characters'
        ),
    })
    .max(80, {
      error: () => biText('নাম ৮০ অক্ষরের মধ্যে রাখুন', 'Keep name within 80 characters'),
    }),
  companyName: z
    .string()
    .trim()
    .min(2, {
      error: () => biText('প্রতিষ্ঠানের নাম লিখুন', 'Enter company name'),
    })
    .max(100, {
      error: () =>
        biText(
          'প্রতিষ্ঠানের নাম ১০০ অক্ষরের মধ্যে রাখুন',
          'Keep company name within 100 characters'
        ),
    }),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const en = normalizeDigitsToEnglish(val).replace(/\s+/g, '');
        return /^01[3-9]\d{8}$/.test(en) || (en.length >= 6 && en.length <= 15);
      },
      {
        error: () =>
          biText(
            'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)',
            'Enter a valid mobile number (e.g. 017XXXXXXXX)'
          ),
      }
    ),
  address: z
    .string()
    .trim()
    .min(2, {
      error: () => biText('ঠিকানা বা এলাকার নাম লিখুন', 'Enter address or area name'),
    })
    .max(120, {
      error: () =>
        biText('ঠিকানা ১২০ অক্ষরের মধ্যে রাখুন', 'Keep address within 120 characters'),
    }),
  notes: z
    .string()
    .trim()
    .max(200, {
      error: () => biText('নোট ২০০ অক্ষরের মধ্যে রাখুন', 'Keep notes within 200 characters'),
    })
    .optional(),
  openingPayableText: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        return parseInputToPaisa(val) >= 0;
      },
      { error: () => biText('সঠিক পরিমাণ লিখুন', 'Enter a valid amount') }
    )
    .optional(),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export const supplierPaymentFormSchema = z.object({
  method: z.enum(['cash', 'bkash', 'nagad', 'rocket', 'bank', 'card', 'other']),
  amountText: z
    .string()
    .trim()
    .refine((val) => parseInputToPaisa(val) > 0, {
      error: () =>
        biText(
          'পরিশোধের পরিমাণ ০-এর বেশি হতে হবে',
          'Payment amount must be greater than 0'
        ),
    }),
  note: z
    .string()
    .trim()
    .max(160, {
      error: () => biText('নোট ১৬০ অক্ষরের মধ্যে রাখুন', 'Keep note within 160 characters'),
    })
    .optional(),
});

export type SupplierPaymentFormValues = z.infer<typeof supplierPaymentFormSchema>;
