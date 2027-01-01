import { create } from 'zustand';

import { createUuid } from '@/lib/utils/ids';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';
export type NetworkStatus = 'online' | 'slow' | 'offline';

export interface ToastMessage {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly variant: ToastVariant;
}

export type DashboardDatePreset = 'today' | 'week' | 'month' | 'year';

interface UiState {
  readonly toasts: readonly ToastMessage[];
  readonly dashboardDatePreset: DashboardDatePreset;
  readonly networkStatus: NetworkStatus;
  readonly sessionExpiredPromptVisible: boolean;
  readonly showToast: (
    title: string,
    variant?: ToastVariant,
    description?: string
  ) => void;
  readonly dismissToast: (id: string) => void;
  readonly setDashboardDatePreset: (preset: DashboardDatePreset) => void;
  readonly setNetworkStatus: (status: NetworkStatus) => void;
  readonly setSessionExpiredPromptVisible: (visible: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  dashboardDatePreset: 'today',
  networkStatus: 'online',
  sessionExpiredPromptVisible: false,
  showToast: (title, variant = 'info', description) => {
    const id = createUuid();
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, title, description, variant }],
    }));
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
  setDashboardDatePreset: (dashboardDatePreset) => set({ dashboardDatePreset }),
  setNetworkStatus: (networkStatus) => set({ networkStatus }),
  setSessionExpiredPromptVisible: (sessionExpiredPromptVisible) =>
    set({ sessionExpiredPromptVisible }),
}));
