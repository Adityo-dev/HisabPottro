import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ProductDetailScreen } from '@/features/products/screens/ProductDetailScreen';

export default function ProductDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const productId = typeof id === 'string' ? id : (id?.[0] ?? '');
  return <ProductDetailScreen productId={productId} />;
}
