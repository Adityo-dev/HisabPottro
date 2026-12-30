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
      pathname: '/products/[id]/index' as const,
      params: { id },
    }),
    edit: (id: string) => ({
      pathname: '/products/[id]/edit' as const,
      params: { id },
    }),
    categories: '/products/categories',
    brands: '/products/brands',
    csv: '/products/csv',
  },
} as const;
