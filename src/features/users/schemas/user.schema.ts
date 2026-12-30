import { z } from 'zod';

import { pinSchema, phoneSchema } from '@/features/auth/schemas/auth.schema';
import { biText } from '@/lib/i18n';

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
  password: z.string().trim().min(4, {
    error: () =>
      biText(
        'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন',
        'Password must be at least 4 characters'
      ),
  }),
  pin: pinSchema,
  isActive: z.boolean().default(true),
});

export type MemberFormInput = z.input<typeof memberFormSchema>;
export type MemberFormOutput = z.output<typeof memberFormSchema>;
