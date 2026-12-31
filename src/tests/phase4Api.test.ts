import { customerRepository } from '@/features/customers/repository/customerRepository';
import { supplierRepository } from '@/features/suppliers/repository/supplierRepository';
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

describe('Phase 4 Parties (Customers & Suppliers) API Repositories', () => {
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

  it('lists multi-page customers with dueOnly filter, sort order, and customer khata detail', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/customers?')) {
        if (url.includes('page=1')) {
          return jsonResponse({
            success: true,
            data: [
              {
                id: 'cust-1',
                shopId,
                name: 'আব্দুল বারেক',
                phone: '01711111111',
                address: 'মিরপুর ১০',
                notes: null,
                totalPurchasePaisa: 120000,
                totalDebitPaisa: 120000,
                totalPaidPaisa: 90000,
                currentDuePaisa: 30000,
                saleCount: 2,
                createdAt: '2026-12-01T00:00:00.000Z',
              },
            ],
            meta: { page: 1, limit: 100, total: 2, totalPages: 2 },
            requestId: 'req-c1',
          });
        }
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'cust-2',
              shopId,
              name: 'রফিকুল ইসলাম',
              phone: '01822222222',
              address: 'চকবাজার',
              notes: 'নিয়মিত ক্রেতা',
              totalPurchasePaisa: 250000,
              totalDebitPaisa: 250000,
              totalPaidPaisa: 150000,
              currentDuePaisa: 100000,
              saleCount: 4,
              createdAt: '2026-12-02T00:00:00.000Z',
            },
          ],
          meta: { page: 2, limit: 100, total: 2, totalPages: 2 },
          requestId: 'req-c2',
        });
      }

      if (url.endsWith('/api/v1/customers/cust-2')) {
        return jsonResponse({
          success: true,
          data: {
            customer: {
              id: 'cust-2',
              shopId,
              name: 'রফিকুল ইসলাম',
              phone: '01822222222',
              address: 'চকবাজার',
              notes: 'নিয়মিত ক্রেতা',
              createdAt: '2026-12-02T00:00:00.000Z',
            },
            totalDebitPaisa: 250000,
            totalCreditPaisa: 150000,
            totalPaidPaisa: 150000,
            totalPurchasePaisa: 250000,
            saleCount: 4,
            currentDuePaisa: 100000,
            entries: [
              {
                id: 'le-2',
                entryType: 'DUE_COLLECTION',
                debitPaisa: 0,
                creditPaisa: 50000,
                runningBalancePaisa: 100000,
                referenceType: 'payment',
                referenceId: 'pay-1',
                paymentMethod: 'bkash',
                invoiceNo: null,
                note: 'বিকাশ আদায়',
                entryDate: '2026-12-28T10:00:00.000Z',
              },
              {
                id: 'le-1',
                entryType: 'SALE_CHARGE',
                debitPaisa: 150000,
                creditPaisa: 0,
                runningBalancePaisa: 150000,
                referenceType: 'sale',
                referenceId: 'sale-1',
                paymentMethod: null,
                invoiceNo: 'INV-0012',
                note: 'বিক্রি INV-0012',
                entryDate: '2026-12-20T10:00:00.000Z',
              },
            ],
            paymentHistory: [
              {
                id: 'pay-1',
                method: 'bkash',
                amountPaisa: 50000,
                note: 'বিকাশ আদায়',
                paidAt: '2026-12-28T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-cdetail',
        });
      }

      if (url.endsWith('/api/v1/customers/missing-cust')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'NOT_FOUND', message: 'কাস্টমার পাওয়া যায়নি' },
            requestId: 'req-c404',
          },
          404
        );
      }

      return jsonResponse({ success: true, data: null, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const list = await customerRepository.getCustomers(shopId, {
      search: 'রফিক',
      dueOnly: true,
    });
    expect(list).toHaveLength(2);
    expect(list[0]?.id).toBe('cust-2');
    expect(list[0]?.currentDuePaisa).toBe(100000);
    expect(list[0]?.saleCount).toBe(4);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('dueOnly=true');

    const detail = await customerRepository.getCustomerById('cust-2');
    expect(detail).not.toBeNull();
    expect(detail?.totalPurchasePaisa).toBe(250000);
    expect(detail?.ledgerEntries[0]?.paymentMethod).toBe('bkash');
    expect(detail?.ledgerEntries[0]?.runningBalancePaisa).toBe(100000);
    expect(detail?.ledgerEntries[1]?.invoiceNo).toBe('INV-0012');
    expect(detail?.paymentHistory).toHaveLength(1);

    const missing = await customerRepository.getCustomerById('missing-cust');
    expect(missing).toBeNull();
  });

  it('creates, updates (without openingDuePaisa), collects due, and adds khata due', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/customers') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.phone).toBe('01712345678');
        expect(body.openingDuePaisa).toBe(25000);
        return jsonResponse(
          { success: true, data: { id: 'cust-new' }, requestId: 'req-create' },
          201
        );
      }
      if (url.endsWith('/api/v1/customers/cust-new') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body));
        expect(body.openingDuePaisa).toBeUndefined();
        expect(body.phone).toBe('01799998888');
        return jsonResponse(
          { success: true, data: { id: 'cust-new' }, requestId: 'req-patch' },
          200
        );
      }
      if (url.endsWith('/api/v1/customers/cust-new/khata') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        if (body.mode === 'collection') {
          return jsonResponse(
            {
              success: true,
              data: { payment: { id: 'pay-collect' }, ledger: { id: 'le-c' } },
              requestId: 'req-collect',
            },
            201
          );
        }
        return jsonResponse(
          { success: true, data: { id: 'le-due' }, requestId: 'req-due' },
          201
        );
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const createdId = await customerRepository.createCustomer(shopId, {
      name: 'নতুন ক্রেতা',
      phone: '০১৭১২৩৪৫৬৭৮',
      address: 'উত্তরা',
      notes: null,
      openingDuePaisa: 25000,
    });
    expect(createdId).toBe('cust-new');

    await customerRepository.updateCustomer('cust-new', {
      name: 'হালনাগাদ ক্রেতা',
      phone: '০১৭৯৯৯৯৮৮৮৮',
      address: 'বনানী',
      notes: 'আপডেটেড',
      openingDuePaisa: 99999,
    });

    const paymentId = await customerRepository.collectDue(shopId, userId, {
      customerId: 'cust-new',
      method: 'nagad',
      amountPaisa: 10000,
      note: 'আংশিক পরিশোধ',
    });
    expect(paymentId).toBe('pay-collect');

    const entryId = await customerRepository.addCustomerDue(shopId, {
      customerId: 'cust-new',
      amountPaisa: 15000,
      note: 'চিনি বাকি',
    });
    expect(entryId).toBe('le-due');

    await expect(
      customerRepository.collectDue(shopId, userId, {
        customerId: 'cust-new',
        method: 'cash',
        amountPaisa: 0,
        note: null,
      })
    ).rejects.toThrow();
  });

  it('handles supplier list, detail ledger, create, update, and payment mutations', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/suppliers?')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'sup-1',
              shopId,
              name: 'মো. করিম',
              companyName: 'মেসার্স করিম ট্রেডার্স',
              phone: '01911223344',
              address: 'মৌলভীবাজার',
              notes: null,
              totalPurchasePaisa: 400000,
              totalPaidPaisa: 250000,
              currentPayablePaisa: 150000,
              purchaseCount: 3,
              createdAt: '2026-12-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-s1',
        });
      }
      if (url.endsWith('/api/v1/suppliers/sup-1') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          data: {
            supplier: {
              id: 'sup-1',
              shopId,
              name: 'মো. করিম',
              companyName: 'মেসার্স করিম ট্রেডার্স',
              phone: '01911223344',
              address: 'মৌলভীবাজার',
              notes: null,
              createdAt: '2026-12-01T00:00:00.000Z',
            },
            totalCreditPaisa: 400000,
            totalDebitPaisa: 250000,
            totalPaidPaisa: 250000,
            totalPurchasePaisa: 400000,
            purchaseCount: 3,
            currentPayablePaisa: 150000,
            entries: [
              {
                id: 'sle-1',
                entryType: 'SUPPLIER_PAYMENT',
                debitPaisa: 100000,
                creditPaisa: 0,
                runningPayablePaisa: 150000,
                referenceType: 'payment',
                referenceId: 'spay-1',
                paymentMethod: 'bank',
                note: 'ব্যাংক পেমেন্ট',
                entryDate: '2026-12-27T12:00:00.000Z',
              },
            ],
            paymentHistory: [
              {
                id: 'spay-1',
                method: 'bank',
                amountPaisa: 100000,
                note: 'ব্যাংক পেমেন্ট',
                paidAt: '2026-12-27T12:00:00.000Z',
              },
            ],
          },
          requestId: 'req-sdetail',
        });
      }
      if (url.endsWith('/api/v1/suppliers/missing-sup')) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'NOT_FOUND', message: 'সাপ্লায়ার পাওয়া যায়নি' },
            requestId: 'req-s404',
          },
          404
        );
      }
      if (url.endsWith('/api/v1/suppliers') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        expect(body.openingPayablePaisa).toBe(50000);
        expect(body.phone).toBe('01955556666');
        return jsonResponse(
          { success: true, data: { id: 'sup-new' }, requestId: 'req-sc' },
          201
        );
      }
      if (url.endsWith('/api/v1/suppliers/sup-new') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body));
        expect(body.openingPayablePaisa).toBeUndefined();
        return jsonResponse(
          { success: true, data: { id: 'sup-new' }, requestId: 'req-sp' },
          200
        );
      }
      if (url.endsWith('/api/v1/suppliers/sup-new/payments') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: true,
            data: { payment: { id: 'spay-new' }, ledger: { id: 'sle-new' } },
            requestId: 'req-spay',
          },
          201
        );
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const suppliers = await supplierRepository.getSuppliers(shopId, {
      payableOnly: true,
    });
    expect(suppliers).toHaveLength(1);
    expect(suppliers[0]?.currentPayablePaisa).toBe(150000);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('payableOnly=true');

    const detail = await supplierRepository.getSupplierById('sup-1');
    expect(detail?.ledgerEntries[0]?.runningPayablePaisa).toBe(150000);
    expect(detail?.ledgerEntries[0]?.paymentMethod).toBe('bank');
    expect(detail?.paymentHistory).toHaveLength(1);

    expect(await supplierRepository.getSupplierById('missing-sup')).toBeNull();

    const createdId = await supplierRepository.createSupplier(shopId, {
      name: 'জাহিদ',
      companyName: 'জাহিদ এন্টারপ্রাইজ',
      phone: '০১৯৫৫৫৫৬৬৬৬',
      address: 'চট্টগ্রাম',
      notes: null,
      openingPayablePaisa: 50000,
    });
    expect(createdId).toBe('sup-new');

    await supplierRepository.updateSupplier('sup-new', {
      name: 'জাহিদ হোসেন',
      companyName: 'জাহিদ এন্টারপ্রাইজ লি.',
      phone: '01955556666',
      address: 'চট্টগ্রাম',
      notes: 'আপডেটেড',
      openingPayablePaisa: 12345,
    });

    const payId = await supplierRepository.paySupplier(shopId, userId, {
      supplierId: 'sup-new',
      method: 'bkash',
      amountPaisa: 25000,
      note: 'আংশিক পরিশোধ',
    });
    expect(payId).toBe('spay-new');
  });
});
