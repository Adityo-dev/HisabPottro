import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';
import type { UserRole } from '@/lib/constants/app';

export type PermissionKey =
  | 'sales.create'
  | 'sales.return'
  | 'purchases.manage'
  | 'products.manage'
  | 'inventory.adjust'
  | 'parties.manage'
  | 'expenses.manage'
  | 'cashbook.manage'
  | 'reports.view'
  | 'users.manage'
  | 'settings.manage';

export const PERMISSION_KEYS: readonly PermissionKey[] = [
  'sales.create',
  'sales.return',
  'purchases.manage',
  'products.manage',
  'inventory.adjust',
  'parties.manage',
  'expenses.manage',
  'cashbook.manage',
  'reports.view',
  'users.manage',
  'settings.manage',
] as const;

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  'sales.create': 'বিক্রি ও রসিদ তৈরি',
  'sales.return': 'বিক্রি রিটার্ন ও ফেরত',
  'purchases.manage': 'ক্রয় ও সাপ্লায়ার চালান',
  'products.manage': 'পণ্য, ক্যাটাগরি ও দাম পরিবর্তন',
  'inventory.adjust': 'স্টক সমন্বয় ও ট্রান্সফার',
  'parties.manage': 'কাস্টমার ও সাপ্লায়ার খাতা',
  'expenses.manage': 'দোকানের খরচ লেখা ও দেখা',
  'cashbook.manage': 'ক্যাশবুক জমার হিসাব',
  'reports.view': 'রিপোর্ট ও লাভ-ক্ষতি দেখা',
  'users.manage': 'সদস্য ও রোল নিয়ন্ত্রণ',
  'settings.manage': 'দোকানের তথ্য ও সেটিংস',
};

export const PERMISSION_LABELS_EN: Record<PermissionKey, string> = {
  'sales.create': 'Create sales & receipts',
  'sales.return': 'Process sales returns & refunds',
  'purchases.manage': 'Manage purchases & supplier bills',
  'products.manage': 'Manage products, categories & prices',
  'inventory.adjust': 'Adjust & transfer stock',
  'parties.manage': 'Manage customer & supplier ledgers',
  'expenses.manage': 'Record & view shop expenses',
  'cashbook.manage': 'Manage cashbook entries',
  'reports.view': 'View reports & profit/loss',
  'users.manage': 'Manage team members & roles',
  'settings.manage': 'Manage shop profile & settings',
};

export function getPermissionLabel(
  key: PermissionKey,
  locale?: AppLocale
): string {
  const activeLocale = locale ?? useSessionStore.getState().locale;
  return activeLocale === 'en'
    ? (PERMISSION_LABELS_EN[key] ?? key)
    : (PERMISSION_LABELS[key] ?? key);
}

export const ROLE_PERMISSIONS: Record<UserRole, readonly PermissionKey[]> = {
  owner: [...PERMISSION_KEYS],
  admin: [...PERMISSION_KEYS],
  manager: [
    'sales.create',
    'sales.return',
    'purchases.manage',
    'products.manage',
    'inventory.adjust',
    'parties.manage',
    'expenses.manage',
    'cashbook.manage',
    'reports.view',
  ],
  cashier: [
    'sales.create',
    'sales.return',
    'parties.manage',
    'expenses.manage',
  ],
  staff: ['sales.create', 'products.manage'],
};

export function hasPermission(
  role: UserRole | null | undefined,
  permission: PermissionKey
): boolean {
  const serverPermissions = useSessionStore.getState().permissions;
  if (serverPermissions && serverPermissions.length > 0) {
    return serverPermissions.includes(permission);
  }
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}
