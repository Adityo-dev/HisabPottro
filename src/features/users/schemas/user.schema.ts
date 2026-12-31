import { z } from 'zod';

import { pinSchema, phoneSchema } from '@/features/auth/schemas/auth.schema';
import { biText } from '@/lib/i18n';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

export const USER_ROLE_VALUES = [
  'owner',
  'admin',
  'manager',
  'cashier',
  'staff',
] as const;

export const memberFormSchema = z.object({
  fullName: z.string().trim().min(2, {
    error: () =>
      biText('কমপক্ষে ২ অক্ষরের নাম লিখুন', 'Enter at least 2 characters for name'),
  }),
  phone: phoneSchema,
  role: z.enum(USER_ROLE_VALUES),
  password: z.string().trim().min(8, {
    error: () =>
      biText(
        'কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন',
        'Password must be at least 8 characters'
      ),
  }),
  pin: pinSchema,
  isActive: z.boolean().default(true),
});

export const memberEditFormSchema = z.object({
  fullName: memberFormSchema.shape.fullName,
  phone: phoneSchema,
  role: z.enum(USER_ROLE_VALUES),
  password: z
    .string()
    .trim()
    .refine((val) => val.length === 0 || val.length >= 8, {
      error: () =>
        biText(
          'নতুন পাসওয়ার্ড দিলে কমপক্ষে ৮ অক্ষর হতে হবে',
          'New password must be at least 8 characters'
        ),
    })
    .default(''),
  pin: z
    .string()
    .trim()
    .transform(normalizeDigitsToEnglish)
    .refine((val) => val.length === 0 || /^\d{4}$/.test(val), {
      error: () =>
        biText('নতুন পিন দিলে ৪ সংখ্যার হতে হবে', 'New PIN must be 4 digits'),
    })
    .default(''),
  isActive: z.boolean().default(true),
});

export type MemberFormInput = z.input<typeof memberFormSchema>;
export type MemberFormOutput = z.output<typeof memberFormSchema>;
