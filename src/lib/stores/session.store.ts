import { create } from 'zustand';

export type AppLocale = 'bn' | 'en';

interface SessionState {
  readonly currentUserId: string | null;
  readonly currentShopId: string | null;
  readonly isUnlocked: boolean;
  readonly locale: AppLocale;
  readonly setSession: (userId: string, shopId: string) => void;
  readonly setShop: (shopId: string) => void;
  readonly setUnlocked: (unlocked: boolean) => void;
  readonly setLocale: (locale: AppLocale) => void;
  readonly clearSession: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  currentUserId: null,
  currentShopId: null,
  isUnlocked: false,
  locale: 'bn',
  setSession: (currentUserId, currentShopId) =>
    set({ currentUserId, currentShopId, isUnlocked: true }),
  setShop: (currentShopId) => set({ currentShopId }),
  setUnlocked: (isUnlocked) => set({ isUnlocked }),
  setLocale: (locale) => set({ locale }),
  clearSession: () =>
    set({ currentUserId: null, currentShopId: null, isUnlocked: false }),
}));
