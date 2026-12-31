import { tokenStorage } from '@/lib/api/tokenStorage';
import { useSessionStore } from '@/lib/stores/session.store';
import { brandRepository } from '@/features/brands/repository/brandRepository';
import { categoryRepository } from '@/features/categories/repository/categoryRepository';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import { productRepository } from '@/features/products/repository/productRepository';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

describe('Phase 3 Catalog & Inventory API Repositories', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    await tokenStorage.setTokens({
      accessToken: 'valid_access_token',
      refreshToken: 'valid_refresh_token_12345678901234567890',
    });
    useSessionStore.getState().setSession(
      '10000000-0000-4000-8000-000000000001',
      '11111111-1111-4111-8111-111111111111'
    );
  });

  afterEach(async () => {
    globalThis.fetch = originalFetch;
    await tokenStorage.clearAll();
    useSessionStore.getState().clearSession();
    jest.restoreAllMocks();
  });

  it('lists categories, brands, paginated products, and maps bulk price delta', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/products/categories')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'cat-1',
              shopId: '11111111-1111-4111-8111-111111111111',
              name: 'চাল, ডাল ও আটা',
              parentId: null,
              sortOrder: 1,
              productCount: 3,
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
          ],
          requestId: 'req-cat',
        });
      }
      if (url.endsWith('/api/v1/products/brands')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'brand-1',
              shopId: '11111111-1111-4111-8111-111111111111',
              name: 'প্রাণ (PRAN)',
              productCount: 2,
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
          ],
          requestId: 'req-brand',
        });
      }
      if (url.includes('/api/v1/products?') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'prod-1',
              shopId: '11111111-1111-4111-8111-111111111111',
              categoryId: 'cat-1',
              category: { id: 'cat-1', name: 'চাল, ডাল ও আটা' },
              brandId: 'brand-1',
              brand: { id: 'brand-1', name: 'প্রাণ (PRAN)' },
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
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          requestId: 'req-prod',
        });
      }
      if (url.endsWith('/api/v1/products/bulk-price') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body ?? '{}')) as {
          mode: string;
          delta: number;
          targetField: string;
        };
        expect(body.mode).toBe('percent');
        expect(body.delta).toBe(-10);
        expect(body.targetField).toBe('selling_price_paisa');
        return jsonResponse({
          success: true,
          data: { updatedCount: 1 },
          requestId: 'req-bulk',
        });
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const cats = await categoryRepository.list('11111111-1111-4111-8111-111111111111');
    expect(cats[0]?.productCount).toBe(3);

    const brands = await brandRepository.list('11111111-1111-4111-8111-111111111111');
    expect(brands[0]?.productCount).toBe(2);

    const page = await productRepository.getProductsPage(
      '11111111-1111-4111-8111-111111111111',
      { search: '৮৯০১', sort: 'price_desc', stockFilter: 'in_stock' }
    );
    expect(page.totalCount).toBe(1);
    expect(page.items[0]?.currentStock).toBe(33);

    const updatedCount = await productRepository.bulkUpdatePrices({
      productIds: ['11111111-1111-4111-8111-111111111101'],
      targetField: 'selling_price_paisa',
      mode: 'percent_decrease',
      value: 10,
    });
    expect(updatedCount).toBe(1);
  });

  it('loads inventory overview, movements, and posts adjustments & transfers', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/inventory')) {
        return jsonResponse({
          success: true,
          data: {
            valuation: {
              totalProducts: 2,
              totalUnits: 15,
              lowStockCount: 1,
              outOfStockCount: 1,
              expiringSoonCount: 0,
              totalCostValuePaisa: 50000,
              totalSellingValuePaisa: 65000,
              potentialProfitPaisa: 15000,
            },
            items: [
              {
                id: 'p-1',
                shopId: '11111111-1111-4111-8111-111111111111',
                categoryName: 'দুগ্ধ',
                brandName: null,
                name: 'মিল্ক',
                sku: 'MK-1',
                barcode: null,
                baseUnit: 'প্যাক',
                packUnit: null,
                packConversionFactor: 1,
                purchasePricePaisa: 9000,
                sellingPricePaisa: 10500,
                minStock: 10,
                trackExpiry: false,
                currentStock: 5,
                stockValueCostPaisa: 45000,
                stockValueSellingPaisa: 52500,
                nearestExpiryDate: null,
                nearestBatchNumber: null,
              },
              {
                id: 'p-2',
                shopId: '11111111-1111-4111-8111-111111111111',
                categoryName: 'সাবান',
                brandName: null,
                name: 'ডাভ',
                sku: 'DV-1',
                barcode: null,
                baseUnit: 'পিস',
                packUnit: null,
                packConversionFactor: 1,
                purchasePricePaisa: 9500,
                sellingPricePaisa: 11500,
                minStock: 10,
                trackExpiry: false,
                currentStock: 0,
                stockValueCostPaisa: 0,
                stockValueSellingPaisa: 0,
                nearestExpiryDate: null,
                nearestBatchNumber: null,
              },
            ],
          },
          requestId: 'req-inv',
        });
      }
      if (url.endsWith('/api/v1/inventory/adjustments') && init?.method === 'POST') {
        return jsonResponse({ success: true, data: { id: 'mv-1' }, requestId: 'req-adj' }, 201);
      }
      if (url.endsWith('/api/v1/inventory/transfers') && init?.method === 'POST') {
        return jsonResponse({ success: true, data: { id: 'mv-2' }, requestId: 'req-trf' }, 201);
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const lowOverview = await inventoryRepository.getInventoryOverview(
      '11111111-1111-4111-8111-111111111111',
      { filter: 'low' }
    );
    expect(lowOverview.items).toHaveLength(1);
    expect(lowOverview.items[0]?.id).toBe('p-1');
    expect(lowOverview.valuation.outOfStockCount).toBe(1);

    await inventoryRepository.adjustStock('shop', 'user', {
      productId: 'p-1',
      direction: 'in',
      unitMode: 'base',
      quantity: 5,
      unitCostPaisa: 9000,
      note: 'নতুন স্টক',
    });
    await inventoryRepository.transferStock('shop', 'user', {
      productId: 'p-1',
      targetType: 'internal_location',
      targetLocationLabel: 'কাউন্টার',
      unitMode: 'base',
      quantity: 2,
      note: 'ডিসপ্লে',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/inventory/adjustments'),
      expect.objectContaining({ method: 'POST' })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/inventory/transfers'),
      expect.objectContaining({ method: 'POST' })
    );
  });
});
