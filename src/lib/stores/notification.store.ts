import { create } from 'zustand';

export interface NotificationPreferences {
  readonly lowStockEnabled: boolean;
  readonly expiryEnabled: boolean;
  readonly dueReminderEnabled: boolean;
  readonly paymentAlertEnabled: boolean;
}

interface NotificationState {
  readonly readIds: readonly string[];
  readonly preferences: NotificationPreferences;
  readonly markRead: (id: string) => void;
  readonly markAllRead: (ids: readonly string[]) => void;
  readonly setPreference: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  readonly resetUnread: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  readIds: [],
  preferences: {
    lowStockEnabled: true,
    expiryEnabled: true,
    dueReminderEnabled: true,
    paymentAlertEnabled: true,
  },
  markRead: (id) =>
    set((state) => ({
      readIds: state.readIds.includes(id)
        ? state.readIds
        : [...state.readIds, id],
    })),
  markAllRead: (ids) =>
    set((state) => {
      const merged = new Set([...state.readIds, ...ids]);
      return { readIds: Array.from(merged) };
    }),
  setPreference: (key, value) =>
    set((state) => ({
      preferences: {
        ...state.preferences,
        [key]: value,
      },
    })),
  resetUnread: () => set({ readIds: [] }),
}));
