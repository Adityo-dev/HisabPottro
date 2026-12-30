import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { authRepository } from '@/features/auth/repository/authRepository';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { expenseRepository } from '@/features/expenses/repository/expenseRepository';
import { notificationRepository } from '@/features/notifications/repository/notificationRepository';
import { NotificationsScreen } from '@/features/notifications/screens/NotificationsScreen';
import { buildReceiptShareMessage } from '@/features/receipts/components/ThermalReceiptPreview';
import { ReceiptsCenterScreen } from '@/features/receipts/screens/ReceiptsCenterScreen';
import { salesRepository } from '@/features/sales/repository/salesRepository';
import type { SaleDetail } from '@/features/sales/types/sales.types';
import { settingsRepository } from '@/features/settings/repository/settingsRepository';
import {
  changeCredentialsSchema,
  shopProfileSchema,
} from '@/features/settings/schemas/settings.schema';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import { userRepository } from '@/features/users/repository/userRepository';
import { memberFormSchema } from '@/features/users/schemas/user.schema';
import { UsersScreen } from '@/features/users/screens/UsersScreen';
import { VoiceAssistantScreen } from '@/features/voice-assistant/screens/VoiceAssistantScreen';
import { hasPermission } from '@/lib/constants/permissions';
import { useNotificationStore } from '@/lib/stores/notification.store';
import { useSessionStore } from '@/lib/stores/session.store';
import { AppThemeProvider } from '@/lib/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: mockPush,
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));

const activeClients: QueryClient[] = [];

function trackClient(client: QueryClient) {
  activeClients.push(client);
  return client;
}

afterEach(() => {
  while (activeClients.length > 0) {
    activeClients.pop()?.clear();
  }
});

async function renderWithProviders(ui: React.ReactElement) {
  const client = trackClient(
    new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })
  );
  const view = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={client}>
        <AppThemeProvider>{ui}</AppThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
  return {
    client,
    result: view,
  };
}

const MOCK_SALE_DETAIL: SaleDetail = {
  id: 'sale-1',
  invoiceNo: 'INV-2026-001',
  customerId: 'cust-1',
  customerName: 'মোঃ জসিম উদ্দিন',
  customerPhone: '01755667788',
  grandTotalPaisa: 125000,
  paidPaisa: 100000,
  duePaisa: 25000,
  paymentStatus: 'partial',
  status: 'completed',
  itemCount: 1,
  soldAt: '2026-12-30T10:15:00.000Z',
  subtotalPaisa: 125000,
  discountPaisa: 0,
  taxPaisa: 0,
  roundOffPaisa: 0,
  note: null,
  shopName: SEED_SHOPS[0]!.name,
  shopPhone: SEED_SHOPS[0]!.phone,
  shopAddress: SEED_SHOPS[0]!.address,
  items: [
    {
      id: 'line-1',
      productId: 'prod-1',
      productName: 'মিনিকেট চাল (৫ কেজি)',
      unitName: 'বস্তা',
      displayQuantity: 2,
      baseQuantity: 10,
      conversionFactor: 5,
      unitPricePaisa: 62500,
      costPricePaisa: 56000,
      discountPaisa: 0,
      netTotalPaisa: 125000,
      returnedDisplayQuantity: 0,
    },
  ],
  payments: [
    {
      id: 'pay-1',
      direction: 'in',
      method: 'bkash',
      amountPaisa: 100000,
      note: null,
      paidAt: '2026-12-30T10:15:00.000Z',
    },
  ],
};

describe('Phase 7 permissions & validation schemas', () => {
  it('enforces role permission boundaries and validates Bengali digit forms', () => {
    expect(hasPermission('owner', 'users.manage')).toBe(true);
    expect(hasPermission('owner', 'settings.manage')).toBe(true);
    expect(hasPermission('manager', 'reports.view')).toBe(true);
    expect(hasPermission('manager', 'users.manage')).toBe(false);
    expect(hasPermission('cashier', 'sales.create')).toBe(true);
    expect(hasPermission('cashier', 'purchases.manage')).toBe(false);
    expect(hasPermission(null, 'sales.create')).toBe(false);

    const parsedMember = memberFormSchema.parse({
      fullName: 'তানভীর হোসেন',
      phone: '০১৭১১২২৩৩৪৪',
      role: 'cashier',
      password: 'pass1234',
      pin: '৪৫৬৭',
      isActive: true,
    });
    expect(parsedMember.phone).toBe('01711223344');
    expect(parsedMember.pin).toBe('4567');

    const parsedShop = shopProfileSchema.parse({
      name: 'নতুন বাংলা স্টোর',
      businessType: 'মুদি দোকান',
      phone: '০১৮১৯২২৩৩৪৪',
      address: 'মিরপুর ১০, ঢাকা',
    });
    expect(parsedShop.phone).toBe('01819223344');

    const parsedCreds = changeCredentialsSchema.parse({
      currentPassword: 'demo1234',
      newPassword: 'newpass1',
      newPin: '৭৮৯০',
    });
    expect(parsedCreds.newPin).toBe('7890');
  });
});

describe('Phase 7 UsersScreen', () => {
  beforeEach(() => {
    useSessionStore
      .getState()
      .setSession(SEED_USERS[0]!.id, SEED_SHOPS[0]!.id);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders shop switcher, members, and permission matrix', async () => {
    jest.spyOn(authRepository, 'getSessionDetails').mockResolvedValue({
      user: {
        ...SEED_USERS[0]!,
        isActive: true,
        deletedAt: null,
      },
      shop: {
        ...SEED_SHOPS[0]!,
        currencyCode: 'BDT',
        deletedAt: null,
      },
    });
    jest.spyOn(userRepository, 'getTeamOverview').mockResolvedValue({
      shops: SEED_SHOPS.map((s) => ({
        ...s,
        currencyCode: 'BDT',
        deletedAt: null,
      })),
      members: [
        {
          id: SEED_USERS[0]!.id,
          shopId: SEED_SHOPS[0]!.id,
          shopName: SEED_SHOPS[0]!.name,
          fullName: SEED_USERS[0]!.fullName,
          phone: SEED_USERS[0]!.phone,
          role: 'owner',
          isActive: true,
          demoPassword: SEED_USERS[0]!.demoPassword,
          demoPin: SEED_USERS[0]!.demoPin,
          createdAt: SEED_USERS[0]!.createdAt,
          updatedAt: SEED_USERS[0]!.updatedAt,
        },
      ],
    });

    const { result } = await renderWithProviders(<UsersScreen />);

    expect(
      await result.findByText(`${SEED_USERS[0]!.fullName} (আপনি)`)
    ).toBeTruthy();
    expect(result.getByText('রোল ও অনুমতি তালিকা')).toBeTruthy();
    expect(result.getByText('বিক্রি ও রসিদ তৈরি')).toBeTruthy();
  });
});

describe('Phase 7 ReceiptsCenterScreen', () => {
  beforeEach(() => {
    useSessionStore
      .getState()
      .setSession(SEED_USERS[0]!.id, SEED_SHOPS[0]!.id);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('builds share message and switches between 58mm, 80mm, and PDF previews', async () => {
    const shareText = buildReceiptShareMessage(MOCK_SALE_DETAIL, 'pdf');
    expect(shareText).toContain('INV-2026-001');
    expect(shareText).toContain('মিনিকেট চাল (৫ কেজি)');

    jest.spyOn(salesRepository, 'getShopCheckoutSettings').mockResolvedValue({
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: true,
      receiptWidthMm: 58,
    });
    jest.spyOn(salesRepository, 'getSalesHistory').mockResolvedValue([
      {
        id: MOCK_SALE_DETAIL.id,
        invoiceNo: MOCK_SALE_DETAIL.invoiceNo,
        customerId: MOCK_SALE_DETAIL.customerId,
        customerName: MOCK_SALE_DETAIL.customerName,
        grandTotalPaisa: MOCK_SALE_DETAIL.grandTotalPaisa,
        paidPaisa: MOCK_SALE_DETAIL.paidPaisa,
        duePaisa: MOCK_SALE_DETAIL.duePaisa,
        paymentStatus: 'partial',
        status: 'completed',
        itemCount: 1,
        soldAt: MOCK_SALE_DETAIL.soldAt,
      },
    ]);
    jest
      .spyOn(salesRepository, 'getSaleById')
      .mockResolvedValue(MOCK_SALE_DETAIL);

    const { result } = await renderWithProviders(<ReceiptsCenterScreen />);

    expect(await result.findByText('মিনিকেট চাল (৫ কেজি)')).toBeTruthy();

    await fireEvent.press(result.getByText('PDF চালান'));
    expect(await result.findByText('বিক্রয় চালান (PDF)')).toBeTruthy();
    expect(result.getByText('ক্রেতার স্বাক্ষর')).toBeTruthy();
  });
});

describe('Phase 7 VoiceAssistantScreen', () => {
  beforeEach(() => {
    useSessionStore
      .getState()
      .setSession(SEED_USERS[0]!.id, SEED_SHOPS[0]!.id);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('answers live sales question and executes confirmed voice expense entry', async () => {
    jest.spyOn(dashboardRepository, 'getSummary').mockResolvedValue({
      periodSalesPaisa: 450000,
      periodSalesCount: 8,
      periodCollectedPaisa: 380000,
      periodDueSalesPaisa: 70000,
      periodPurchasesPaisa: 120000,
      periodExpensesPaisa: 30000,
      periodNetProfitPaisa: 95000,
      totalCashPaisa: 800000,
      customerReceivablesPaisa: 120000,
      supplierPayablesPaisa: 60000,
      totalProductsCount: 27,
      lowStockCount: 3,
      outOfStockCount: 1,
      cashAccounts: [],
      chartPoints: [],
      recentTransactions: [],
      recentActivity: [],
      lowStockProducts: [],
      topCustomerDues: [],
    });
    jest.spyOn(expenseRepository, 'getExpenseCategories').mockResolvedValue([
      {
        id: 'cat-exp-1',
        shopId: SEED_SHOPS[0]!.id,
        name: 'চা-নাস্তা ও আপ্যায়ন',
        totalAmountPaisa: 0,
        expenseCount: 0,
      },
    ]);
    const createExpenseSpy = jest
      .spyOn(expenseRepository, 'createExpense')
      .mockResolvedValue('exp-created-1');

    const { result } = await renderWithProviders(<VoiceAssistantScreen />);

    await fireEvent.press(result.getByText('আজকের বিক্রি ও লাভ'));
    await waitFor(() => {
      expect(result.getAllByText(/নিট লাভ ৳/).length).toBeGreaterThanOrEqual(1);
    });

    await fireEvent.press(result.getByText('খরচ যোগ করুন'));
    expect(await result.findByText('নিশ্চিতকরণ প্রয়োজন')).toBeTruthy();

    await fireEvent.press(result.getByText('নিশ্চিত ও সংরক্ষণ করুন'));
    await waitFor(() => {
      expect(createExpenseSpy).toHaveBeenCalledTimes(1);
    });
  });
});

describe('Phase 7 NotificationsScreen & SettingsScreen', () => {
  beforeEach(() => {
    useSessionStore
      .getState()
      .setSession(SEED_USERS[0]!.id, SEED_SHOPS[0]!.id);
    useNotificationStore.getState().resetUnread();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('displays SQLite notifications, marks all read, and navigates on tap', async () => {
    jest.spyOn(notificationRepository, 'getNotifications').mockResolvedValue([
      {
        id: 'notif-1',
        category: 'low_stock',
        badgeLabel: 'কম স্টক',
        title: 'লাক্স সাবান — কম স্টক',
        description: 'বর্তমান মজুদ ৩ পিস',
        severity: 'warning',
        amountPaisa: null,
        routeKind: 'inventory',
        entityId: 'prod-lux',
        timestamp: '2026-12-30T10:00:00.000Z',
      },
    ]);

    const { result } = await renderWithProviders(<NotificationsScreen />);

    expect(await result.findByText('লাক্স সাবান — কম স্টক')).toBeTruthy();
    await fireEvent.press(result.getByText('সব পড়া হয়েছে'));
    expect(useNotificationStore.getState().readIds).toContain('notif-1');

    await fireEvent.press(result.getByText('লাক্স সাবান — কম স্টক'));
    expect(mockPush).toHaveBeenCalledWith('/inventory');
  });

  it('loads settings overview and persists billing rule switches', async () => {
    jest.spyOn(authRepository, 'getSessionDetails').mockResolvedValue({
      user: {
        ...SEED_USERS[0]!,
        isActive: true,
        deletedAt: null,
      },
      shop: {
        ...SEED_SHOPS[0]!,
        currencyCode: 'BDT',
        deletedAt: null,
      },
    });
    jest.spyOn(settingsRepository, 'getSettingsOverview').mockResolvedValue({
      shop: {
        ...SEED_SHOPS[0]!,
        currencyCode: 'BDT',
        deletedAt: null,
      },
      allShops: SEED_SHOPS.map((s) => ({
        ...s,
        currencyCode: 'BDT',
        deletedAt: null,
      })),
      config: {
        id: 'set-1',
        shopId: SEED_SHOPS[0]!.id,
        allowNegativeStock: false,
        defaultTaxPercent: 0,
        roundToTaka: true,
        receiptWidthMm: 58,
        voiceAssistantEnabled: true,
        updatedAt: '2026-12-30T09:00:00.000Z',
      },
      stats: {
        productsCount: 27,
        salesCount: 8,
        customersCount: 12,
        purchasesCount: 5,
        expensesCount: 9,
      },
    });
    const updateConfigSpy = jest
      .spyOn(settingsRepository, 'updateShopConfig')
      .mockResolvedValue();

    const { result } = await renderWithProviders(<SettingsScreen />);

    expect(
      await result.findByText('দোকানের প্রোফাইল ও সেটআপ', {}, { timeout: 4000 })
    ).toBeTruthy();
    expect(result.getAllByText(SEED_SHOPS[0]!.name).length).toBeGreaterThanOrEqual(
      1
    );
    await fireEvent.press(result.getByText('৮০ মিমি রসিদ'));
    await waitFor(() => {
      expect(updateConfigSpy).toHaveBeenCalledWith(
        expect.objectContaining({ receiptWidthMm: 80 })
      );
    });
  }, 15000);
});
