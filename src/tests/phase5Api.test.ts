import { isNegativeStockAllowed } from '@/features/inventory/repository/inventoryRepository';
import { purchaseRepository } from '@/features/purchases/repository/purchaseRepository';
import { salesRepository } from '@/features/sales/repository/salesRepository';
import { tokenStorage } from '@/lib/api/tokenStorage';
import { useSessionStore } from '@/lib/stores/session.store';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

describe('Phase 5 Sales, Purchases & Checkout Settings API Repositories', () => {
  const originalFetch = globalThis.fetch;
  const shopId = '11111111-1111-4111-8111-111111111111';
  const userId = '10000000-0000-4000-8000-000000000001';

  beforeEach(async () => {
    await tokenStorage.setTokens({
      accessToken: 'valid_access_token',
      refreshToken: 'valid_refresh_token_12345678901234567890',
    });
    useSessionStore.getState().setSession(userId, shopId);
  });

  afterEach(async () => {
    globalThis.fetch = originalFetch;
    await tokenStorage.clearAll();
    useSessionStore.getState().clearSession();
    jest.restoreAllMocks();
  });

  it('loads checkout settings, POS products, and creates split-payment & pack-unit sales', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/shop')) {
        return jsonResponse({
          success: true,
          data: {
            id: shopId,
            name: 'মা-বাবা এন্টারপ্রাইজ',
            settings: {
              allowNegativeStock: true,
              defaultTaxPercent: '5',
              roundToTaka: true,
              receiptWidthMm: 80,
            },
          },
          requestId: 'req-shop',
        });
      }

      if (url.includes('/api/v1/products?')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'prod-1',
              categoryId: 'cat-1',
              category: { id: 'cat-1', name: 'সাবান' },
              name: 'লাক্স সাবান',
              sku: 'LUX-100',
              barcode: '890100100010',
              baseUnit: 'পিস',
              packUnit: 'ডজন',
              packConversionFactor: '12',
              purchasePricePaisa: 4600,
              sellingPricePaisa: 5500,
              wholesalePricePaisa: 5000,
              minStock: '10',
              currentStock: 40,
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-pos-prod',
        });
      }

      if (url.endsWith('/api/v1/sales') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.lines[0].usePack).toBe(true);
        expect(body.roundToTaka).toBe(true);
        expect(body.payments).toEqual([
          { method: 'cash', amountPaisa: 40000 },
          { method: 'bkash', amountPaisa: 26000 },
        ]);
        return jsonResponse(
          { success: true, data: { id: 'sale-new' }, requestId: 'req-sale' },
          201
        );
      }

      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const settings = await salesRepository.getShopCheckoutSettings(shopId);
    expect(settings).toEqual({
      allowNegativeStock: true,
      defaultTaxPercent: 5,
      roundToTaka: true,
      receiptWidthMm: 80,
    });
    expect(await isNegativeStockAllowed(shopId)).toBe(true);

    const products = await salesRepository.getPosProducts(shopId, {
      search: '৮৯০১',
      categoryId: 'cat-1',
    });
    expect(products).toHaveLength(1);
    expect(products[0]?.categoryName).toBe('সাবান');
    expect(String(fetchMock.mock.calls[2]?.[0])).toContain('search=8901');

    await expect(
      salesRepository.createSale(shopId, userId, {
        customerId: null,
        items: [
          {
            productId: 'prod-1',
            variantId: null,
            productName: 'লাক্স সাবান',
            unitName: 'ডজন',
            displayQuantity: 1,
            conversionFactor: 12,
            unitPricePaisa: 66000,
            costPricePaisa: 4600,
            lineDiscountPaisa: 0,
          },
        ],
        orderDiscountMode: 'fixed',
        orderDiscountValue: 0,
        taxRatePercent: 0,
        roundToTaka: true,
        payments: [{ method: 'cash', amountPaisa: 10000 }],
        note: null,
      })
    ).rejects.toThrow();

    const saleId = await salesRepository.createSale(shopId, userId, {
      customerId: 'cust-1',
      items: [
        {
          productId: 'prod-1',
          variantId: null,
          productName: 'লাক্স সাবান',
          unitName: 'ডজন',
          displayQuantity: 1,
          conversionFactor: 12,
          unitPricePaisa: 66000,
          costPricePaisa: 4600,
          lineDiscountPaisa: 0,
        },
      ],
      orderDiscountMode: 'fixed',
      orderDiscountValue: 0,
      taxRatePercent: 0,
      roundToTaka: true,
      payments: [
        { method: 'cash', amountPaisa: 40000 },
        { method: 'bkash', amountPaisa: 26000 },
      ],
      note: 'কাউন্টার ডেলিভারি',
    });
    expect(saleId).toBe('sale-new');
  });

  it('handles sales history, receipt detail, 409 stock error, invoice due payment, and sale return', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/sales?')) {
        expect(url).toContain('filter=returned');
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'sale-1',
              invoiceNo: 'INV-0001',
              customerId: 'cust-1',
              customer: { id: 'cust-1', name: 'রফিকুল ইসলাম', phone: '01711111111' },
              grandTotalPaisa: 55000,
              paidPaisa: 30000,
              duePaisa: 25000,
              paymentStatus: 'partial',
              status: 'partial_return',
              itemCount: 2,
              soldAt: '2026-12-28T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-slist',
        });
      }

      if (url.endsWith('/api/v1/sales/sale-1') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          data: {
            id: 'sale-1',
            invoiceNo: 'INV-0001',
            customerId: 'cust-1',
            customer: { id: 'cust-1', name: 'রফিকুল ইসলাম', phone: '01711111111' },
            shop: {
              id: shopId,
              name: 'মা-বাবা এন্টারপ্রাইজ',
              phone: '01711112233',
              address: 'নিউ মার্কেট, ময়মনসিংহ',
            },
            subtotalPaisa: 55000,
            discountPaisa: 0,
            taxPaisa: 0,
            roundOffPaisa: 0,
            grandTotalPaisa: 55000,
            paidPaisa: 30000,
            duePaisa: 25000,
            paymentStatus: 'partial',
            status: 'partial_return',
            note: null,
            itemCount: 1,
            soldAt: '2026-12-28T10:00:00.000Z',
            items: [
              {
                id: 'sitem-1',
                productId: 'prod-1',
                productName: 'লাক্স সাবান',
                unitName: 'পিস',
                displayQuantity: 10,
                baseQuantity: 10,
                conversionFactor: 1,
                unitPricePaisa: 5500,
                costPricePaisa: 4600,
                discountPaisa: 0,
                netTotalPaisa: 55000,
                returnedDisplayQuantity: 2,
              },
            ],
            payments: [
              {
                id: 'spay-1',
                direction: 'in',
                method: 'cash',
                amountPaisa: 30000,
                note: 'বিক্রি INV-0001 আদায়',
                paidAt: '2026-12-28T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-sdet',
        });
      }

      if (url.endsWith('/api/v1/sales/missing-id')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'NOT_FOUND', message: 'বিক্রয় চালান পাওয়া যায়নি' },
            requestId: 'req-404',
          },
          404
        );
      }

      if (url.endsWith('/api/v1/sales/sale-1/payments') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.amountPaisa).toBe(15000);
        return jsonResponse({ success: true, data: {}, requestId: 'req-sp' }, 201);
      }

      if (url.endsWith('/api/v1/sales/sale-1/return') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.lines).toEqual([{ saleItemId: 'sitem-1', returnQuantity: 2 }]);
        expect(body.refundPaisa).toBe(5000);
        return jsonResponse(
          {
            success: true,
            data: { id: 'sale-1', totalReturnValuePaisa: 11000 },
            requestId: 'req-sret',
          },
          200
        );
      }

      if (url.endsWith('/api/v1/sales') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: false,
            error: {
              code: 'INSUFFICIENT_STOCK',
              message: 'লাক্স সাবান-এর পর্যাপ্ত স্টক নেই',
            },
            requestId: 'req-409',
          },
          409
        );
      }

      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const history = await salesRepository.getSalesHistory(shopId, {
      search: 'INV',
      filter: 'returned',
    });
    expect(history).toHaveLength(1);
    expect(history[0]?.duePaisa).toBe(25000);

    const detail = await salesRepository.getSaleById('sale-1');
    expect(detail?.shopName).toBe('মা-বাবা এন্টারপ্রাইজ');
    expect(detail?.items[0]?.returnedDisplayQuantity).toBe(2);

    expect(await salesRepository.getSaleById('missing-id')).toBeNull();

    await salesRepository.collectSaleInvoiceDue(shopId, userId, {
      saleId: 'sale-1',
      method: 'bkash',
      amountPaisa: 15000,
      note: 'বাকি আদায়',
    });

    const returnedVal = await salesRepository.returnSale(shopId, userId, {
      saleId: 'sale-1',
      items: [{ saleItemId: 'sitem-1', returnDisplayQuantity: 2 }],
      cashRefundPaisa: 5000,
      refundMethod: 'cash',
      note: 'ক্ষতিগ্রস্ত পিস',
    });
    expect(returnedVal).toBe(11000);

    await expect(
      salesRepository.createSale(shopId, userId, {
        customerId: null,
        items: [
          {
            productId: 'prod-1',
            variantId: null,
            productName: 'লাক্স সাবান',
            unitName: 'পিস',
            displayQuantity: 100,
            conversionFactor: 1,
            unitPricePaisa: 5500,
            costPricePaisa: 4600,
            lineDiscountPaisa: 0,
          },
        ],
        orderDiscountMode: 'fixed',
        orderDiscountValue: 0,
        taxRatePercent: 0,
        roundToTaka: false,
        payments: [{ method: 'cash', amountPaisa: 550000 }],
        note: null,
      })
    ).rejects.toThrow('লাক্স সাবান-এর পর্যাপ্ত স্টক নেই');
  });

  it('handles supplier purchase products, create, history, detail, due payment, and purchase return', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/products?')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'prod-1',
              name: 'মিনিকেট চাল',
              sku: 'GRC-001',
              baseUnit: 'বস্তা',
              packUnit: null,
              packConversionFactor: '1',
              purchasePricePaisa: 345000,
              trackExpiry: true,
              currentStock: 12,
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-pp',
        });
      }

      if (url.endsWith('/api/v1/purchases') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.orderDiscountMode).toBe('percent');
        expect(body.taxRatePercent).toBe(2);
        expect(body.payments).toEqual([{ method: 'bank', amountPaisa: 500000 }]);
        return jsonResponse(
          { success: true, data: { id: 'pur-new' }, requestId: 'req-pc' },
          201
        );
      }

      if (url.includes('/api/v1/purchases?')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'pur-new',
              invoiceNo: 'PUR-0011',
              supplierId: 'sup-1',
              supplier: {
                id: 'sup-1',
                name: 'করিম',
                companyName: 'মেসার্স করিম ট্রেডার্স',
              },
              grandTotalPaisa: 690000,
              paidPaisa: 500000,
              payablePaisa: 190000,
              paymentStatus: 'partial',
              status: 'completed',
              itemCount: 1,
              purchasedAt: '2026-12-29T10:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-plist',
        });
      }

      if (url.endsWith('/api/v1/purchases/pur-new') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          data: {
            id: 'pur-new',
            invoiceNo: 'PUR-0011',
            supplierId: 'sup-1',
            supplier: {
              id: 'sup-1',
              name: 'করিম',
              companyName: 'মেসার্স করিম ট্রেডার্স',
              phone: '01811223344',
            },
            subtotalPaisa: 690000,
            discountPaisa: 0,
            taxPaisa: 0,
            grandTotalPaisa: 690000,
            paidPaisa: 500000,
            payablePaisa: 190000,
            paymentStatus: 'partial',
            status: 'completed',
            note: null,
            itemCount: 1,
            purchasedAt: '2026-12-29T10:00:00.000Z',
            items: [
              {
                id: 'pi-1',
                productId: 'prod-1',
                productName: 'মিনিকেট চাল',
                unitName: 'বস্তা',
                displayQuantity: 2,
                baseQuantity: 2,
                conversionFactor: 1,
                unitCostPaisa: 345000,
                discountPaisa: 0,
                netTotalPaisa: 690000,
                batchNumber: 'BATCH-1',
                expiryDate: '2027-06-01T00:00:00.000Z',
                returnedDisplayQuantity: 0,
                currentProductStock: 14,
              },
            ],
            payments: [],
          },
          requestId: 'req-pdet',
        });
      }

      if (url.endsWith('/api/v1/purchases/missing-pur')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'NOT_FOUND', message: 'ক্রয় চালান পাওয়া যায়নি' },
            requestId: 'req-p404',
          },
          404
        );
      }

      if (url.endsWith('/api/v1/purchases/pur-new/payments') && init?.method === 'POST') {
        return jsonResponse({ success: true, data: {}, requestId: 'req-ppay' }, 201);
      }

      if (url.endsWith('/api/v1/purchases/pur-new/return') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: { id: 'pur-new', totalReturnValuePaisa: 345000 },
            requestId: 'req-pret',
          },
          200
        );
      }

      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const products = await purchaseRepository.getPurchaseProducts(shopId, 'চাল');
    expect(products).toHaveLength(1);
    expect(products[0]?.trackExpiry).toBe(true);

    const purId = await purchaseRepository.createPurchase(shopId, userId, {
      supplierId: 'sup-1',
      items: [
        {
          productId: 'prod-1',
          productName: 'মিনিকেট চাল',
          unitName: 'বস্তা',
          displayQuantity: 2,
          conversionFactor: 1,
          unitCostPaisa: 345000,
          lineDiscountPaisa: 0,
          batchNumber: 'BATCH-1',
          expiryDate: '2027-06-01',
        },
      ],
      orderDiscountMode: 'percent',
      orderDiscountValue: 5,
      taxRatePercent: 2,
      payments: [{ method: 'bank', amountPaisa: 500000 }],
      note: 'নতুন লট',
    });
    expect(purId).toBe('pur-new');

    const list = await purchaseRepository.getPurchasesHistory(shopId, { filter: 'all' });
    expect(list[0]?.companyName).toBe('মেসার্স করিম ট্রেডার্স');

    const detail = await purchaseRepository.getPurchaseById('pur-new');
    expect(detail?.supplierPhone).toBe('01811223344');
    expect(detail?.items[0]?.currentProductStock).toBe(14);
    expect(await purchaseRepository.getPurchaseById('missing-pur')).toBeNull();

    await purchaseRepository.payPurchaseInvoiceDue(shopId, userId, {
      purchaseId: 'pur-new',
      method: 'cash',
      amountPaisa: 100000,
      note: 'দেনা পরিশোধ',
    });

    const retVal = await purchaseRepository.returnPurchase(shopId, userId, {
      purchaseId: 'pur-new',
      items: [{ purchaseItemId: 'pi-1', returnDisplayQuantity: 1 }],
      cashRefundReceivedPaisa: 0,
      refundMethod: 'cash',
      note: 'ভেজা বস্তা ফেরত',
    });
    expect(retVal).toBe(345000);
  });
});
