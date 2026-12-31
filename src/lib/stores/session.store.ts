import { create } from 'zustand';

import type { AuthUser, ShopSummary } from '@/features/auth/types/auth.types';
import type { PermissionKey } from '@/lib/constants/permissions';

export type AppLocale = 'bn' | 'en';

interface SessionState {
  readonly currentUserId: string | null;
  readonly currentShopId: string | null;
  readonly isUnlocked: boolean;
  readonly authBootstrapped: boolean;
  readonly user: AuthUser | null;
  readonly shop: ShopSummary | null;
  readonly permissions: readonly PermissionKey[] | null;
  readonly locale: AppLocale;
  readonly receiptLocale: AppLocale;
  readonly setSession: (userId: string, shopId: string) => void;
  readonly setAuthSession: (payload: {
    readonly user: AuthUser;
    readonly shop: ShopSummary;
    readonly permissions?: readonly PermissionKey[];
  }) => void;
  readonly setAuthBootstrapped: (bootstrapped: boolean) => void;
  readonly setShop: (shopId: string) => void;
  readonly setUnlocked: (unlocked: boolean) => void;
  readonly setLocale: (locale: AppLocale) => void;
  readonly setReceiptLocale: (locale: AppLocale) => void;
  readonly clearSession: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentUserId: null,
  currentShopId: null,
  isUnlocked: false,
  authBootstrapped: false,
  user: null,
  shop: null,
  permissions: null,
  locale: 'bn',
  receiptLocale: 'bn',
  setSession: (currentUserId, currentShopId) =>
    set({ currentUserId, currentShopId, isUnlocked: true }),
  setAuthSession: ({ user, shop, permissions }) =>
    set({
      currentUserId: user.id,
      currentShopId: shop.id,
      isUnlocked: true,
      authBootstrapped: true,
      user,
      shop,
      permissions: permissions ?? null,
    }),
  setAuthBootstrapped: (authBootstrapped) => set({ authBootstrapped }),
  setShop: (currentShopId) => set({ currentShopId }),
  setUnlocked: (isUnlocked) => set({ isUnlocked }),
  setLocale: (locale) => set({ locale }),
  setReceiptLocale: (receiptLocale) => set({ receiptLocale }),
  clearSession: () =>
    set({
      currentUserId: null,
      currentShopId: null,
      isUnlocked: false,
      user: null,
      shop: null,
      permissions: null,
    }),
}));
