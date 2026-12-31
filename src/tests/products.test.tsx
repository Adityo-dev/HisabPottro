import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { brandRepository } from '@/features/brands/repository/brandRepository';
import { categoryRepository } from '@/features/categories/repository/categoryRepository';
import { productRepository } from '@/features/products/repository/productRepository';
import {
  bulkPriceFormSchema,
  productFormSchema,
  variantFormSchema,
} from '@/features/products/schemas/product.schema';
import { ProductListScreen } from '@/features/products/screens/ProductListScreen';
import type { PaginatedProductsResult } from '@/features/products/types/product.types';
import { AppThemeProvider } from '@/lib/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: mockPush,
    back: jest.fn(),
    canGoBack: () => false,
  }),
}));

const MOCK_PAGE: PaginatedProductsResult = {
  totalCount: 2,
  page: 1,
  pageSize: 20,
  hasMore: false,
  items: [
    {
      id: 'p-1',
      shopId: '11111111-1111-4111-8111-111111111101',
      categoryId: 'c-1',
      categoryName: 'চাল, ডাল ও আটা',
      brandId: 'b-1',
      brandName: 'প্রাণ (PRAN)',
      name: 'মিনিকেট চাল (৫ কেজি)',
      sku: 'GRC-001',
      barcode: '890100100001',
      baseUnit: 'বস্তা',
      packUnit: null,
      packConversionFactor: 1,
      purchasePricePaisa: 34500,
      sellingPricePaisa: 38000,
      wholesalePricePaisa: 36500,
      minStock: 10,
      trackExpiry: false,
      status: 'active',
      currentStock: 33,
      variantCount: 0,
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/miniket.webp',
      imagePublicId: 'miniket',
      createdAt: '2026-12-25T08:00:00.000Z',
      updatedAt: '2026-12-25T08:00:00.000Z',
    },
    {
      id: 'p-2',
      shopId: '11111111-1111-4111-8111-111111111101',
      categoryId: 'c-2',
      categoryName: 'কসমেটিকস ও স্কিনকেয়ার',
      brandId: 'b-2',
      brandName: 'ইউনিলিভার',
      name: 'ডাভ ময়েশ্চারাইজিং সাবান',
      sku: 'COS-017',
      barcode: '890100100017',
      baseUnit: 'পিস',
      packUnit: 'ডজন',
      packConversionFactor: 12,
      purchasePricePaisa: 9500,
      sellingPricePaisa: 11500,
      wholesalePricePaisa: 10500,
      minStock: 10,
      trackExpiry: true,
      status: 'active',
      currentStock: 0,
      variantCount: 1,
      createdAt: '2026-12-25T08:00:00.000Z',
      updatedAt: '2026-12-25T08:00:00.000Z',
    },
  ],
};

describe('Product schemas with Bengali digits', () => {
  it('validates product, variant, and bulk price schemas', () => {
    const product = productFormSchema.parse({
      name: 'লাক্স সাবান',
      categoryId: 'cat-1',
      brandId: null,
      sku: 'LUX-100',
      barcode: '890100100010',
      baseUnit: 'পিস',
      packUnit: 'ডজন',
      packConversionFactor: '১২',
      purchasePrice: '৪৬.০০',
      sellingPrice: '৫৫.০০',
      wholesalePrice: '৫০.০০',
      minStock: '২৪',
      initialStock: '৬০',
      trackExpiry: true,
      batchNumber: 'B-1',
      expiryDate: '2028-01-01',
    });
    expect(product.name).toBe('লাক্স সাবান');

    const variant = variantFormSchema.parse({
      name: 'লাল · L',
      sku: 'SH-L',
      barcode: '',
      size: 'L',
      color: 'লাল',
      weight: '',
      packaging: 'বক্স',
      purchasePrice: '৫০০',
      sellingPrice: '৭৫০',
      wholesalePrice: '৬৫০',
    });
    expect(variant.size).toBe('L');

    const bulk = bulkPriceFormSchema.parse({ value: '১০.৫' });
    expect(bulk.value).toBe('১০.৫');
  });
});

describe('ProductListScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders products, toggles bulk selection, and navigates to add/detail', async () => {
    jest
      .spyOn(categoryRepository, 'list')
      .mockResolvedValue([
        {
          id: 'c-1',
          shopId: '11111111-1111-4111-8111-111111111101',
          name: 'চাল, ডাল ও আটা',
          parentId: null,
          parentName: null,
          sortOrder: 1,
          productCount: 1,
          createdAt: '2026-12-25T08:00:00.000Z',
          updatedAt: '2026-12-25T08:00:00.000Z',
          deletedAt: null,
        },
      ]);
    jest.spyOn(brandRepository, 'list').mockResolvedValue([]);
    jest
      .spyOn(productRepository, 'getProductsPage')
      .mockResolvedValue(MOCK_PAGE);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });

    const { findByText, getByLabelText, getByText, getByRole, queryByLabelText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <QueryClientProvider client={client}>
          <AppThemeProvider>
            <ProductListScreen />
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    );

    expect(await findByText('মিনিকেট চাল (৫ কেজি)')).toBeTruthy();
    expect(getByText('ডাভ ময়েশ্চারাইজিং সাবান')).toBeTruthy();
    expect(getByLabelText('মিনিকেট চাল (৫ কেজি)')).toBeTruthy();
    expect(queryByLabelText('ডাভ ময়েশ্চারাইজিং সাবান')).toBeNull();
    expect(getByText('মোট ২টি পণ্য')).toBeTruthy();

    await fireEvent.press(getByText('মিনিকেট চাল (৫ কেজি)'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/products/[id]',
      params: { id: 'p-1' },
    });

    await fireEvent.press(getByRole('button', { name: 'একাধিক নির্বাচন' }));
    expect(getByText('০টি নির্বাচিত')).toBeTruthy();

    await fireEvent.press(getByText('মিনিকেট চাল (৫ কেজি)'));
    expect(getByText('১টি নির্বাচিত')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'নতুন পণ্য' }));
    expect(mockPush).toHaveBeenCalledWith('/products/new');

    client.clear();
  });
});
