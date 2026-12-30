export const ROUTES = {
  root: '/',
  tabs: {
    dashboard: '/(tabs)',
    sales: '/(tabs)/sales',
    products: '/(tabs)/products',
    parties: '/(tabs)/parties',
    more: '/(tabs)/more',
  },
  auth: {
    login: '/(auth)/login',
  },
  products: {
    new: '/products/new',
    detail: (id: string) => ({
      pathname: '/products/[id]' as const,
      params: { id },
    }),
    edit: (id: string) => ({
      pathname: '/products/edit/[id]' as const,
      params: { id },
    }),
    categories: '/products/categories',
    brands: '/products/brands',
    csv: '/products/csv',
  },
  inventory: {
    index: '/inventory',
  },
  sales: {
    detail: (id: string) => ({
      pathname: '/sales/[id]' as const,
      params: { id },
    }),
  },
  purchases: {
    index: '/purchases/list',
    new: '/purchases/new',
    detail: (id: string) => ({
      pathname: '/purchases/[id]' as const,
      params: { id },
    }),
  },
  customers: {
    detail: (id: string) => ({
      pathname: '/customers/[id]' as const,
      params: { id },
    }),
  },
  suppliers: {
    detail: (id: string) => ({
      pathname: '/suppliers/[id]' as const,
      params: { id },
    }),
  },
  payments: {
    index: '/payments',
  },
  expenses: {
    index: '/expenses',
  },
  cashbook: {
    index: '/cashbook',
  },
  reports: {
    index: '/reports',
  },
  users: {
    index: '/users',
  },
  receipts: {
    index: '/receipts',
  },
  voiceAssistant: {
    index: '/voice-assistant',
  },
  notifications: {
    index: '/notifications',
  },
  settings: {
    index: '/settings',
  },
} as const;
