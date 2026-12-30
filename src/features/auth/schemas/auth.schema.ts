import { z } from 'zod';

import { biText } from '@/lib/i18n';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

export function normalizeBangladeshPhone(raw: string): string {
  const english = normalizeDigitsToEnglish(raw).replace(/[\s\-()]/g, '');
  if (english.startsWith('+880')) {
    return `0${english.slice(4)}`;
  }
  if (english.startsWith('880') && english.length === 13) {
    return `0${english.slice(3)}`;
  }
  return english;
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizeBangladeshPhone)
  .refine((val) => /^01[3-9]\d{8}$/.test(val), {
    error: () =>
      biText(
        'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন ০১৭১১...)',
        'Enter a valid 11-digit mobile number (e.g. 01711...)'
      ),
  });

export const pinSchema = z
  .string()
  .trim()
  .transform(normalizeDigitsToEnglish)
  .refine((val) => /^\d{4}$/.test(val), {
    error: () => biText('৪ সংখ্যার পিন লিখুন', 'Enter a 4-digit PIN'),
  });

export const loginPasswordSchema = z.object({
  phone: phoneSchema,
  password: z
    .string()
    .trim()
    .min(4, {
      error: () =>
        biText(
          'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন',
          'Password must be at least 4 characters'
        ),
    }),
});

export const loginPinSchema = z.object({
  phone: phoneSchema,
  pin: pinSchema,
});

export const forgotPasswordSchema = z.object({
  phone: phoneSchema,
  otp: z
    .string()
    .trim()
    .transform(normalizeDigitsToEnglish)
    .refine((val) => /^\d{4}$/.test(val), {
      error: () =>
        biText(
          '৪ সংখ্যার ডেমো কোড (১২৩৪) দিন',
          'Enter the 4-digit demo code (1234)'
        ),
    }),
  newPassword: z
    .string()
    .trim()
    .min(4, {
      error: () =>
        biText(
          'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে',
          'New password must be at least 4 characters'
        ),
    }),
});

export type LoginPasswordFormValues = z.input<typeof loginPasswordSchema>;
export type LoginPinFormValues = z.input<typeof loginPinSchema>;
export type ForgotPasswordFormValues = z.input<typeof forgotPasswordSchema>;
