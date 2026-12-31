import { cashbookRepository } from '@/features/cashbook/repository/cashbookRepository';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { expenseRepository } from '@/features/expenses/repository/expenseRepository';
import { notificationRepository } from '@/features/notifications/repository/notificationRepository';
import { paymentRepository } from '@/features/payments/repository/paymentRepository';
import { reportsRepository } from '@/features/reports/repository/reportsRepository';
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

describe('Phase 6 Expenses, Cashbook, Payments, Live Reports & Notifications APIs', () => {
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

  it('handles expense categories, overview, create, update, and delete', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/expenses/categories?preset=month')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'ec-1',
              shopId,
              name: 'বিদ্যুৎ বিল',
              totalAmountPaisa: 385000,
              expenseCount: 1,
            },
          ],
          requestId: 'req-ec',
        });
      }
      if (url.endsWith('/api/v1/expenses/categories') && init?.method === 'POST') {
        return jsonResponse(
          { success: true, data: { id: 'ec-new', shopId, name: 'পরিবহন' }, requestId: 'req-ecc' },
          201
        );
      }
      if (url.endsWith('/api/v1/expenses/categories/ec-new') && init?.method === 'DELETE') {
        return jsonResponse({ success: true, data: { deleted: true }, requestId: 'req-ecd' });
      }
      if (url.includes('/api/v1/expenses/overview')) {
        return jsonResponse({
          success: true,
          data: {
            preset: 'month',
            totalAmountPaisa: 385000,
            expenseCount: 1,
            topCategoryName: 'বিদ্যুৎ বিল',
            topCategoryAmountPaisa: 385000,
            categories: [
              { id: 'ec-1', shopId, name: 'বিদ্যুৎ বিল', totalAmountPaisa: 385000, expenseCount: 1 },
            ],
            items: [
              {
                id: 'exp-1',
                shopId,
                categoryId: 'ec-1',
                categoryName: 'বিদ্যুৎ বিল',
                title: 'মিটার বিল',
                amountPaisa: 385000,
                paymentMethod: 'bkash',
                note: null,
                spentAt: '2026-12-28T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-eo',
        });
      }
      if (url.endsWith('/api/v1/expenses') && init?.method === 'POST') {
        return jsonResponse({ success: true, data: { id: 'exp-new' }, requestId: 'req-expc' }, 201);
      }
      if (url.endsWith('/api/v1/expenses/exp-new') && init?.method === 'PATCH') {
        return jsonResponse({ success: true, data: { id: 'exp-new' }, requestId: 'req-expu' });
      }
      if (url.endsWith('/api/v1/expenses/exp-new') && init?.method === 'DELETE') {
        return jsonResponse({ success: true, data: { deleted: true }, requestId: 'req-expd' });
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const cats = await expenseRepository.getExpenseCategories(shopId, 'month');
    expect(cats[0]?.totalAmountPaisa).toBe(385000);
    const createdCat = await expenseRepository.createCategory(shopId, 'পরিবহন');
    expect(createdCat).toBe('ec-new');
    await expenseRepository.deleteCategory('ec-new');

    const overview = await expenseRepository.getExpensesOverview(shopId, { preset: 'month' });
    expect(overview.topCategoryName).toBe('বিদ্যুৎ বিল');
    expect(overview.items[0]?.title).toBe('মিটার বিল');

    const createdExp = await expenseRepository.createExpense(shopId, userId, {
      categoryId: 'ec-1',
      title: 'চা-নাস্তা',
      amountPaisa: 12000,
      paymentMethod: 'cash',
      note: null,
    });
    expect(createdExp).toBe('exp-new');
    await expenseRepository.updateExpense('exp-new', {
      categoryId: 'ec-1',
      title: 'আপ্যায়ন খরচ',
      amountPaisa: 15000,
      paymentMethod: 'bkash',
      note: 'সংশোধিত',
    });
    await expenseRepository.deleteExpense('exp-new');
  });

  it('handles cashbook and payments overview APIs', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/cashbook?')) {
        return jsonResponse({
          success: true,
          data: {
            preset: 'today',
            openingBalancePaisa: 500000,
            cashInPaisa: 250000,
            cashOutPaisa: 50000,
            netPeriodPaisa: 200000,
            closingBalancePaisa: 700000,
            accounts: [
              { method: 'cash', balancePaisa: 500000 },
              { method: 'bkash', balancePaisa: 200000 },
            ],
            entries: [
              {
                id: 'cb-1',
                entryType: 'CASH_IN',
                paymentMethod: 'cash',
                amountPaisa: 250000,
                categoryLabel: 'বিক্রি',
                referenceType: 'sale',
                referenceId: 'sale-1',
                note: 'INV-0001',
                entryAt: '2026-12-30T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-cb',
        });
      }
      if (url.endsWith('/api/v1/cashbook') && init?.method === 'POST') {
        return jsonResponse({ success: true, data: { id: 'cb-new' }, requestId: 'req-cbc' }, 201);
      }
      if (url.includes('/api/v1/payments?')) {
        return jsonResponse({
          success: true,
          data: {
            totalInPaisa: 400000,
            totalOutPaisa: 120000,
            netPaisa: 280000,
            accounts: [
              { method: 'cash', totalInPaisa: 300000, totalOutPaisa: 120000, netPaisa: 180000, txCount: 4 },
              { method: 'bkash', totalInPaisa: 100000, totalOutPaisa: 0, netPaisa: 100000, txCount: 1 },
            ],
            records: [
              {
                id: 'pay-1',
                partyType: 'customer',
                partyId: 'cust-1',
                partyName: 'রফিকুল ইসলাম',
                referenceType: 'sale',
                referenceId: 'sale-1',
                direction: 'in',
                method: 'bkash',
                amountPaisa: 100000,
                note: 'বিকাশ পেমেন্ট',
                paidAt: '2026-12-30T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-pay',
        });
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const cb = await cashbookRepository.getCashbookOverview(shopId, { preset: 'today' });
    expect(cb.closingBalancePaisa).toBe(700000);
    expect(cb.accounts.find((a) => a.method === 'bkash')?.label).toBe('বিকাশ');
    const cbId = await cashbookRepository.createCashEntry(shopId, userId, {
      entryType: 'CASH_IN',
      paymentMethod: 'cash',
      amountPaisa: 100000,
      categoryLabel: 'অতিরিক্ত মূলধন',
      note: null,
    });
    expect(cbId).toBe('cb-new');

    const payments = await paymentRepository.getPaymentsOverview(shopId, { direction: 'all' });
    expect(payments.netPaisa).toBe(280000);
    expect(payments.records[0]?.partyName).toBe('রফিকুল ইসলাম');
  });

  it('maps live dashboard, handles 403 safely, maps reports overview, and builds live notifications without SQLite', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/v1/reports/dashboard')) {
        return jsonResponse({
          success: true,
          data: {
            periodSalesPaisa: 500000,
            periodSalesCount: 6,
            periodCollectedPaisa: 420000,
            periodDueSalesPaisa: 80000,
            periodPurchasesPaisa: 200000,
            periodExpensesPaisa: 30000,
            periodNetProfitPaisa: 95000,
            totalCashPaisa: 650000,
            cashAccounts: { cash: 500000, bkash: 150000 },
            customerReceivablesPaisa: 80000,
            supplierPayablesPaisa: 45000,
            totalProductsCount: 28,
            lowStockCount: 1,
            outOfStockCount: 0,
            lowStockProducts: [
              {
                id: 'prod-1',
                name: 'লাক্স সাবান',
                baseUnit: 'পিস',
                currentStock: 3,
                minStock: 10,
                sellingPricePaisa: 5500,
              },
            ],
            topCustomerDues: [
              { customerId: 'cust-1', name: 'হাজী সেলিম', phone: '01711112233', duePaisa: 80000 },
            ],
            chartPoints: [
              { dateKey: '2026-12-29', label: '29/12', salesPaisa: 200000, expensesPaisa: 10000 },
              { dateKey: '2026-12-30', label: '30/12', salesPaisa: 300000, expensesPaisa: 20000 },
            ],
            recentTransactions: [
              {
                id: 'sale-1',
                type: 'sale',
                title: 'INV-0018',
                subtitle: 'হাজী সেলিম',
                amountPaisa: 55000,
                status: 'paid',
                occurredAt: '2026-12-30T10:00:00.000Z',
              },
            ],
            recentActivity: [
              {
                id: 'mv-1',
                movementType: 'SALE',
                quantityDelta: -2,
                productName: 'লাক্স সাবান',
                baseUnit: 'পিস',
                createdAt: '2026-12-30T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-dash',
        });
      }
      if (url.includes('/api/v1/reports/overview')) {
        return jsonResponse({
          success: true,
          data: {
            preset: 'year',
            salesTotalPaisa: 900000,
            salesCount: 8,
            salesCollectedPaisa: 800000,
            salesDuePaisa: 100000,
            cogsPaisa: 620000,
            grossProfitPaisa: 280000,
            grossMarginPercent: 31.1,
            expensesTotalPaisa: 80000,
            netProfitPaisa: 200000,
            netMarginPercent: 22.2,
            purchasesTotalPaisa: 500000,
            purchasesPaidPaisa: 400000,
            purchasesDuePaisa: 100000,
            purchasesCount: 3,
            chartSeries: [
              {
                dateKey: '2026-12',
                isoDate: '2026-12-01T00:00:00.000Z',
                isToday: true,
                salesPaisa: 900000,
                expensePaisa: 80000,
              },
            ],
            bestSellingProducts: [],
            lowStockProducts: [],
            expenseCategories: [],
            customerDues: [],
            supplierPayables: [],
            paymentMethods: [{ method: 'cash', totalInPaisa: 800000, totalOutPaisa: 400000, count: 10 }],
          },
          requestId: 'req-rep',
        });
      }
      if (url.endsWith('/api/v1/inventory')) {
        return jsonResponse({
          success: true,
          data: {
            valuation: { totalUnits: 3, totalCostValuePaisa: 13800, totalRetailValuePaisa: 16500, lowStockCount: 1, outOfStockCount: 0 },
            items: [
              {
                id: 'prod-1',
                name: 'লাক্স সাবান',
                sku: 'LUX-100',
                barcode: null,
                categoryName: 'সাবান',
                baseUnit: 'পিস',
                minStock: 10,
                currentStock: 3,
                purchasePricePaisa: 4600,
                sellingPricePaisa: 5500,
                trackExpiry: true,
                nearestBatchNumber: 'B-1',
                nearestExpiryDate: new Date().toISOString().slice(0, 10),
              },
            ],
          },
          requestId: 'req-inv',
        });
      }
      if (url.includes('/api/v1/customers?')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: 'cust-1',
              shopId,
              name: 'হাজী সেলিম',
              phone: '01711112233',
              address: 'ঢাকা',
              notes: null,
              currentDuePaisa: 80000,
              createdAt: '2026-12-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-c',
        });
      }
      if (url.includes('/api/v1/payments?')) {
        return jsonResponse({
          success: true,
          data: {
            totalInPaisa: 55000,
            totalOutPaisa: 0,
            netPaisa: 55000,
            accounts: [],
            records: [
              {
                id: 'pay-9',
                partyType: 'customer',
                partyId: 'cust-1',
                partyName: 'হাজী সেলিম',
                referenceType: 'sale',
                referenceId: 'sale-1',
                direction: 'in',
                method: 'cash',
                amountPaisa: 55000,
                note: 'নগদ বিক্রি',
                paidAt: '2026-12-30T10:00:00.000Z',
              },
            ],
          },
          requestId: 'req-npay',
        });
      }
      return jsonResponse({ success: true, data: {}, requestId: 'req-x' });
    });

    globalThis.fetch = fetchMock;

    const dash = await dashboardRepository.getSummary(shopId, 'month');
    expect(dash.periodSalesCount).toBe(6);
    expect(dash.cashAccounts.find((c) => c.method === 'bkash')?.balancePaisa).toBe(150000);
    expect(dash.recentActivity[0]?.title).toBe('লাক্স সাবান');
    expect(dash.chartPoints[1]?.label).toBe('আজ');

    const rep = await reportsRepository.getReportsOverview(shopId, 'year');
    expect(rep.netProfitPaisa).toBe(200000);
    expect(rep.paymentMethods[0]?.label).toBe('নগদ');

    const alerts = await notificationRepository.getNotifications(shopId, {
      lowStockEnabled: true,
      expiryEnabled: true,
      dueReminderEnabled: true,
      paymentAlertEnabled: true,
    });
    expect(alerts.some((a) => a.category === 'low_stock')).toBe(true);
    expect(alerts.some((a) => a.category === 'expiry')).toBe(true);
    expect(alerts.some((a) => a.category === 'due_reminder')).toBe(true);
    expect(alerts.some((a) => a.category === 'activity')).toBe(true);

    // 403 Forbidden on dashboard should gracefully return empty summary for staff/cashier
    globalThis.fetch = jest.fn(async () =>
      jsonResponse(
        { success: false, error: { code: 'FORBIDDEN', message: 'অনুমতি নেই' }, requestId: 'req-403' },
        403
      )
    );
    const restricted = await dashboardRepository.getSummary(shopId, 'today');
    expect(restricted.periodSalesPaisa).toBe(0);
    expect(restricted.recentTransactions).toEqual([]);
  });
});
