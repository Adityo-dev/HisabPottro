import { z } from 'zod';

import { pinSchema, phoneSchema } from '@/features/auth/schemas/auth.schema';
import { biText } from '@/lib/i18n';

export const shopProfileSchema = z.object({
  name: z.string().trim().min(2, {
    error: () =>
      biText(
        'কমপক্ষে ২ অক্ষরের দোকানের নাম লিখুন',
        'Shop name must be at least 2 characters'
      ),
  }),
  businessType: z.string().trim().min(2, {
    error: () => biText('ব্যবসার ধরন লিখুন', 'Enter business type'),
  }),
  phone: phoneSchema,
  address: z.string().trim().min(2, {
    error: () => biText('দোকানের ঠিকানা লিখুন', 'Enter shop address'),
  }),
});

export const changeCredentialsSchema = z.object({
  currentPassword: z.string().trim().min(4, {
    error: () => biText('বর্তমান পাসওয়ার্ড লিখুন', 'Enter current password'),
  }),
  newPassword: z.string().trim().min(8, {
    error: () =>
      biText(
        'নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে',
        'New password must be at least 8 characters'
      ),
  }),
  newPin: pinSchema,
});

export type ShopProfileFormValues = z.input<typeof shopProfileSchema>;
export type ChangeCredentialsFormValues = z.input<typeof changeCredentialsSchema>;
