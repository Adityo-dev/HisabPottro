import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';

export const PAYMENT_METHOD_LABELS = {
  cash: 'নগদ',
  bkash: 'বিকাশ',
  nagad: 'নগদ (Nagad)',
  rocket: 'রকেট',
  bank: 'ব্যাংক',
  card: 'কার্ড',
  other: 'অন্যান্য',
} as const;

export const PAYMENT_METHOD_LABELS_EN: Record<PaymentMethodCode, string> = {
  cash: 'Cash',
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  bank: 'Bank',
  card: 'Card',
  other: 'Other',
};

export type PaymentMethodCode = keyof typeof PAYMENT_METHOD_LABELS;

export function getPaymentMethodLabel(
  code: PaymentMethodCode,
  locale?: AppLocale
): string {
  const activeLocale = locale ?? useSessionStore.getState().locale;
  return activeLocale === 'en'
    ? (PAYMENT_METHOD_LABELS_EN[code] ?? code)
    : (PAYMENT_METHOD_LABELS[code] ?? code);
}

export const USER_ROLE_LABELS = {
  owner: 'মালিক',
  admin: 'অ্যাডমিন',
  manager: 'ম্যানেজার',
  cashier: 'ক্যাশিয়ার',
  staff: 'কর্মী',
} as const;

export const USER_ROLE_LABELS_EN: Record<UserRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  cashier: 'Cashier',
  staff: 'Staff',
};

export type UserRole = keyof typeof USER_ROLE_LABELS;

export function getUserRoleLabel(role: UserRole, locale?: AppLocale): string {
  const activeLocale = locale ?? useSessionStore.getState().locale;
  return activeLocale === 'en'
    ? (USER_ROLE_LABELS_EN[role] ?? role)
    : (USER_ROLE_LABELS[role] ?? role);
}

export const APP_CONFIG = {
  appNameBn: 'হিসাবপত্তর',
  appNameEn: 'HisabPottro',
  currencyCode: 'BDT',
  currencySymbol: '৳',
  defaultPageSize: 30,
  searchDebounceMs: 250,
} as const;
