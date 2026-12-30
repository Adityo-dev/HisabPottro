import { create } from 'zustand';

import type { DiscountMode } from '@/lib/utils/calculations/sales.calculation';

export type CartUnitMode = 'base' | 'pack';

export interface CartItemDraft {
  readonly productId: string;
  readonly variantId: string | null;
  readonly name: string;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly unitMode: CartUnitMode;
  readonly unitName: string;
  readonly quantity: number;
  readonly unitPricePaisa: number;
  readonly baseUnitSellingPricePaisa: number;
  readonly baseUnitCostPricePaisa: number;
  readonly availableBaseStock: number;
  readonly discountPaisa: number;
}

interface CartState {
  readonly items: readonly CartItemDraft[];
  readonly customerId: string | null;
  readonly orderDiscountMode: DiscountMode;
  readonly orderDiscountValue: number;
  readonly orderDiscountPaisa: number;
  readonly taxRatePercent: number;
  readonly roundToTaka: boolean;
  readonly note: string;
  readonly addItem: (item: CartItemDraft) => void;
  readonly updateQuantity: (
    productId: string,
    variantId: string | null,
    quantity: number
  ) => void;
  readonly toggleItemUnit: (
    productId: string,
    variantId: string | null
  ) => void;
  readonly updateItemDiscount: (
    productId: string,
    variantId: string | null,
    discountPaisa: number
  ) => void;
  readonly removeItem: (productId: string, variantId: string | null) => void;
  readonly setCustomerId: (customerId: string | null) => void;
  readonly setOrderDiscount: (mode: DiscountMode, value: number) => void;
  readonly setOrderDiscountPaisa: (discountPaisa: number) => void;
  readonly setTaxRatePercent: (rate: number) => void;
  readonly setRoundToTaka: (roundToTaka: boolean) => void;
  readonly setNote: (note: string) => void;
  readonly clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  customerId: null,
  orderDiscountMode: 'fixed',
  orderDiscountValue: 0,
  orderDiscountPaisa: 0,
  taxRatePercent: 0,
  roundToTaka: false,
  note: '',
  addItem: (item) =>
    set((state) => {
      const existingIndex = state.items.findIndex(
        (entry) =>
          entry.productId === item.productId && entry.variantId === item.variantId
      );
      if (existingIndex === -1) {
        return { items: [...state.items, item] };
      }
      const next = [...state.items];
      const existing = next[existingIndex];
      if (!existing) return state;
      next[existingIndex] = {
        ...existing,
        quantity: existing.quantity + item.quantity,
      };
      return { items: next };
    }),
  updateQuantity: (productId, variantId, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter(
              (entry) =>
                !(entry.productId === productId && entry.variantId === variantId)
            )
          : state.items.map((entry) =>
              entry.productId === productId && entry.variantId === variantId
                ? { ...entry, quantity }
                : entry
            ),
    })),
  toggleItemUnit: (productId, variantId) =>
    set((state) => ({
      items: state.items.map((entry) => {
        if (entry.productId !== productId || entry.variantId !== variantId) {
          return entry;
        }
        if (!entry.packUnit || entry.packConversionFactor <= 1) {
          return entry;
        }
        const nextMode: CartUnitMode =
          entry.unitMode === 'base' ? 'pack' : 'base';
        const nextUnitName =
          nextMode === 'pack' ? entry.packUnit : entry.baseUnit;
        const nextUnitPricePaisa =
          nextMode === 'pack'
            ? Math.round(
                entry.baseUnitSellingPricePaisa * entry.packConversionFactor
              )
            : entry.baseUnitSellingPricePaisa;

        return {
          ...entry,
          unitMode: nextMode,
          unitName: nextUnitName,
          unitPricePaisa: nextUnitPricePaisa,
        };
      }),
    })),
  updateItemDiscount: (productId, variantId, discountPaisa) =>
    set((state) => ({
      items: state.items.map((entry) =>
        entry.productId === productId && entry.variantId === variantId
          ? { ...entry, discountPaisa: Math.max(0, Math.round(discountPaisa)) }
          : entry
      ),
    })),
  removeItem: (productId, variantId) =>
    set((state) => ({
      items: state.items.filter(
        (entry) =>
          !(entry.productId === productId && entry.variantId === variantId)
      ),
    })),
  setCustomerId: (customerId) => set({ customerId }),
  setOrderDiscount: (orderDiscountMode, orderDiscountValue) =>
    set({
      orderDiscountMode,
      orderDiscountValue: Math.max(0, orderDiscountValue),
      orderDiscountPaisa:
        orderDiscountMode === 'fixed' ? Math.max(0, Math.round(orderDiscountValue)) : 0,
    }),
  setOrderDiscountPaisa: (orderDiscountPaisa) =>
    set({
      orderDiscountMode: 'fixed',
      orderDiscountValue: Math.max(0, Math.round(orderDiscountPaisa)),
      orderDiscountPaisa: Math.max(0, Math.round(orderDiscountPaisa)),
    }),
  setTaxRatePercent: (taxRatePercent) =>
    set({ taxRatePercent: Math.max(0, taxRatePercent) }),
  setRoundToTaka: (roundToTaka) => set({ roundToTaka }),
  setNote: (note) => set({ note }),
  clearCart: () =>
    set({
      items: [],
      customerId: null,
      orderDiscountMode: 'fixed',
      orderDiscountValue: 0,
      orderDiscountPaisa: 0,
      taxRatePercent: 0,
      roundToTaka: false,
      note: '',
    }),
}));
