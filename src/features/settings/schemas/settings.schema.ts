import { z } from 'zod';

import { pinSchema, phoneSchema } from '@/features/auth/schemas/auth.schema';

export const shopProfileSchema = z.object({
  name: z.string().trim().min(2, 'কমপক্ষে ২ অক্ষরের দোকানের নাম লিখুন'),
  businessType: z.string().trim().min(2, 'ব্যবসার ধরন লিখুন'),
  phone: phoneSchema,
  address: z.string().trim().min(2, 'দোকানের ঠিকানা লিখুন'),
});

export const changeCredentialsSchema = z.object({
  currentPassword: z.string().trim().min(4, 'বর্তমান পাসওয়ার্ড লিখুন'),
  newPassword: z
    .string()
    .trim()
    .min(4, 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে'),
  newPin: pinSchema,
});

export type ShopProfileFormValues = z.input<typeof shopProfileSchema>;
export type ChangeCredentialsFormValues = z.input<typeof changeCredentialsSchema>;
