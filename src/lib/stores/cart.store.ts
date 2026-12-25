import { create } from 'zustand';

export interface CartItemDraft {
  readonly productId: string;
  readonly variantId: string | null;
  readonly name: string;
  readonly unitName: string;
  readonly quantity: number;
  readonly unitPricePaisa: number;
  readonly discountPaisa: number;
}

interface CartState {
  readonly items: readonly CartItemDraft[];
  readonly customerId: string | null;
  readonly orderDiscountPaisa: number;
  readonly note: string;
  readonly addItem: (item: CartItemDraft) => void;
  readonly updateQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  readonly removeItem: (productId: string, variantId: string | null) => void;
  readonly setCustomerId: (customerId: string | null) => void;
  readonly setOrderDiscountPaisa: (discountPaisa: number) => void;
  readonly setNote: (note: string) => void;
  readonly clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  customerId: null,
  orderDiscountPaisa: 0,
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
  removeItem: (productId, variantId) =>
    set((state) => ({
      items: state.items.filter(
        (entry) => !(entry.productId === productId && entry.variantId === variantId)
      ),
    })),
  setCustomerId: (customerId) => set({ customerId }),
  setOrderDiscountPaisa: (orderDiscountPaisa) => set({ orderDiscountPaisa }),
  setNote: (note) => set({ note }),
  clearCart: () =>
    set({ items: [], customerId: null, orderDiscountPaisa: 0, note: '' }),
}));
