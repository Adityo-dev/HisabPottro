import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ProductFormScreen } from '@/features/products/screens/ProductFormScreen';

export default function EditProductRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const productId = typeof id === 'string' ? id : (id?.[0] ?? '');
  return <ProductFormScreen mode="edit" productId={productId} />;
}
