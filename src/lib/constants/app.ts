export const PAYMENT_METHOD_LABELS = {
  cash: 'নগদ',
  bkash: 'বিকাশ',
  nagad: 'নগদ (Nagad)',
  rocket: 'রকেট',
  bank: 'ব্যাংক',
  card: 'কার্ড',
  other: 'অন্যান্য',
} as const;

export type PaymentMethodCode = keyof typeof PAYMENT_METHOD_LABELS;

export const USER_ROLE_LABELS = {
  owner: 'মালিক',
  admin: 'অ্যাডমিন',
  manager: 'ম্যানেজার',
  cashier: 'ক্যাশিয়ার',
  staff: 'কর্মী',
} as const;

export type UserRole = keyof typeof USER_ROLE_LABELS;

export const APP_CONFIG = {
  appNameBn: 'হিসাবপত্তর',
  appNameEn: 'HisabPottro',
  currencyCode: 'BDT',
  currencySymbol: '৳',
  defaultPageSize: 30,
  searchDebounceMs: 250,
} as const;
