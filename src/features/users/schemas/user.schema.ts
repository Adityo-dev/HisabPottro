import { z } from 'zod';

import { pinSchema, phoneSchema } from '@/features/auth/schemas/auth.schema';

export const USER_ROLE_VALUES = [
  'owner',
  'admin',
  'manager',
  'cashier',
  'staff',
] as const;

export const memberFormSchema = z.object({
  fullName: z.string().trim().min(2, 'কমপক্ষে ২ অক্ষরের নাম লিখুন'),
  phone: phoneSchema,
  role: z.enum(USER_ROLE_VALUES),
  password: z.string().trim().min(4, 'কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন'),
  pin: pinSchema,
  isActive: z.boolean().default(true),
});

export type MemberFormInput = z.input<typeof memberFormSchema>;
export type MemberFormOutput = z.output<typeof memberFormSchema>;
