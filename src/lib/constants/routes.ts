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
    pin: '/(auth)/pin',
    forgotPassword: '/(auth)/forgot-password',
    shopSelect: '/(auth)/shop-select',
    shopSetup: '/(auth)/shop-setup',
  },
} as const;
