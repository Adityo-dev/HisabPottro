import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';
import { loginPasswordSchema } from '@/features/auth/schemas/auth.schema';
import { customerRepository } from '@/features/customers/repository/customerRepository';
import { customerFormSchema } from '@/features/customers/schemas/customer.schema';
import { CustomerDetailScreen } from '@/features/customers/screens/CustomerDetailScreen';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { expenseFormSchema } from '@/features/expenses/schemas/expense.schema';
import {
  buildReceiptShareMessage,
  ThermalReceiptPreview,
} from '@/features/receipts/components/ThermalReceiptPreview';
import type { SaleDetail } from '@/features/sales/types/sales.types';
import { settingsRepository } from '@/features/settings/repository/settingsRepository';
import { SettingsScreen } from '@/features/settings/screens/SettingsScreen';
import { authRepository } from '@/features/auth/repository/authRepository';
import { processBanglaVoiceCommand } from '@/features/voice-assistant/utils/voiceCommandEngine';
import {
  getPaymentMethodLabel,
  getUserRoleLabel,
} from '@/lib/constants/app';
import { getPermissionLabel } from '@/lib/constants/permissions';
import { biText, translate } from '@/lib/i18n';
import { bn } from '@/lib/i18n/locales/bn';
import { en } from '@/lib/i18n/locales/en';
import { useSessionStore } from '@/lib/stores/session.store';
import { AppThemeProvider } from '@/lib/theme';
import { formatCompactPaisa, formatPaisa } from '@/lib/utils/currency';
import {
  formatDateBn,
  formatDateTimeBn,
  formatShortDateBn,
  getMonthShortBn,
  getWeekdayShortBn,
} from '@/lib/utils/date';
import { toLocaleDigits } from '@/lib/utils/digits';
import { formatQuantity, localizeUnitName } from '@/lib/utils/number';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ id: 'cust-1' }),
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
  useSessionStore.getState().setLocale('bn');
  useSessionStore.getState().setReceiptLocale('bn');
  jest.restoreAllMocks();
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
  return { client, result: view };
}

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

const SAMPLE_SALE: SaleDetail = {
  id: 'sale-i18n-1',
  invoiceNo: 'INV-2026-099',
  customerId: 'cust-1',
  customerName: 'মোঃ জসিম উদ্দিন',
  customerPhone: '01755667788',
  grandTotalPaisa: 125000,
  paidPaisa: 100000,
  duePaisa: 25000,
  paymentStatus: 'partial',
  status: 'completed',
  itemCount: 1,
  soldAt: '2026-12-25T14:30:00.000Z',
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
      unitName: 'পিস',
      displayQuantity: 5,
      baseQuantity: 5,
      conversionFactor: 1,
      unitPricePaisa: 25000,
      costPricePaisa: 22000,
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
      paidAt: '2026-12-25T14:30:00.000Z',
    },
  ],
};

describe('Bilingual i18n dictionary, formatters & validation', () => {
  it('maintains 1:1 key parity between bn and en dictionaries', () => {
    const bnKeys = collectLeafKeys(bn as unknown as Record<string, unknown>);
    const enKeys = collectLeafKeys(en as unknown as Record<string, unknown>);
    expect(enKeys).toEqual(bnKeys);
    expect(translate('nav.dashboard', undefined, 'bn')).toBe('ড্যাশবোর্ড');
    expect(translate('nav.dashboard', undefined, 'en')).toBe('Dashboard');
  });

  it('formats currency, quantities, units, dates, and labels in both languages', () => {
    useSessionStore.getState().setLocale('en');
    expect(biText('বাংলা', 'English')).toBe('English');
    expect(toLocaleDigits('০১৭১১', 'en')).toBe('01711');
    expect(toLocaleDigits('01711', 'bn')).toBe('০১৭১১');
    expect(formatPaisa(125000)).toBe('৳ 1,250.00');
    expect(formatCompactPaisa(15000000)).toBe('৳ 1.5 L');
    expect(localizeUnitName('কেজি')).toBe('kg');
    expect(formatQuantity(25, 'কেজি')).toBe('25 kg');

    const sample = new Date(2026, 11, 25, 14, 30, 0);
    expect(formatDateBn(sample)).toBe('25 December 2026');
    expect(formatShortDateBn(sample)).toBe('25 Dec');
    expect(formatDateTimeBn(sample)).toBe('25 Dec 2026, 2:30 PM');
    expect(getWeekdayShortBn(sample)).toBe('Fri');
    expect(getMonthShortBn(sample)).toBe('Dec');

    expect(getPaymentMethodLabel('bkash')).toBe('bKash');
    expect(getUserRoleLabel('cashier')).toBe('Cashier');
    expect(getPermissionLabel('sales.create')).toBe('Create sales & receipts');
  });

  it('evaluates Zod validation errors in the active locale at runtime', () => {
    useSessionStore.getState().setLocale('bn');
    const bnRes = loginPasswordSchema.safeParse({ phone: '123', password: '12' });
    expect(bnRes.success).toBe(false);
    if (!bnRes.success) {
      expect(bnRes.error.issues[0]?.message).toContain('সঠিক');
    }

    useSessionStore.getState().setLocale('en');
    const enRes = loginPasswordSchema.safeParse({ phone: '123', password: '12' });
    expect(enRes.success).toBe(false);
    if (!enRes.success) {
      expect(enRes.error.issues[0]?.message).toContain('11-digit mobile number');
    }

    const custRes = customerFormSchema.safeParse({
      name: 'A',
      phone: '12',
      address: 'X',
    });
    expect(custRes.success).toBe(false);
    if (!custRes.success) {
      expect(custRes.error.issues[0]?.message).toContain('at least 2 characters');
    }

    const expRes = expenseFormSchema.safeParse({
      categoryId: '',
      title: 'A',
      amountText: '0',
      paymentMethod: 'cash',
    });
    expect(expRes.success).toBe(false);
    if (!expRes.success) {
      expect(expRes.error.issues[0]?.message).toBe('Select an expense category');
    }
  });

  it('handles bilingual voice assistant queries dynamically', async () => {
    jest.spyOn(dashboardRepository, 'getSummary').mockResolvedValue({
      periodSalesPaisa: 320000,
      periodSalesCount: 4,
      periodCollectedPaisa: 300000,
      periodDueSalesPaisa: 20000,
      periodPurchasesPaisa: 100000,
      periodExpensesPaisa: 20000,
      periodNetProfitPaisa: 65000,
      totalCashPaisa: 500000,
      customerReceivablesPaisa: 40000,
      supplierPayablesPaisa: 10000,
      totalProductsCount: 27,
      lowStockCount: 2,
      outOfStockCount: 0,
      cashAccounts: [],
      chartPoints: [],
      recentTransactions: [],
      recentActivity: [],
      lowStockProducts: [],
      topCustomerDues: [],
    });

    const res = await processBanglaVoiceCommand(
      "What are today's total sales?",
      SEED_SHOPS[0]!.id,
      'en'
    );
    expect(res.intent).toBe('today_summary');
    expect(res.replyText).toContain('Today across 4 invoices');
    expect(res.replyText).toContain('৳ 3,200.00');
  });
});

describe('Bilingual UI components & screens', () => {
  it('switches LoginScreen cleanly between Bangla and English', async () => {
    useSessionStore.getState().setLocale('en');
    const { result } = await renderWithProviders(<LoginScreen />);

    expect(await result.findByText('Sign In')).toBeTruthy();
    expect(result.getByText('Mobile Number')).toBeTruthy();
    expect(result.getByText('4-Digit PIN')).toBeTruthy();
  });

  it('renders ThermalReceiptPreview in English independently from app UI language', async () => {
    useSessionStore.getState().setLocale('bn');
    useSessionStore.getState().setReceiptLocale('en');

    const shareMsg = buildReceiptShareMessage(SAMPLE_SALE, '58');
    expect(shareMsg).toContain('Grand Total: ৳ 1,250.00');
    expect(shareMsg).toContain('5 pcs');

    const { result } = await renderWithProviders(
      <ThermalReceiptPreview sale={SAMPLE_SALE} format="58" />
    );

    expect(await result.findByText('Grand Total')).toBeTruthy();
    expect(result.getAllByText('৳ 1,250.00').length).toBeGreaterThanOrEqual(1);
  });

  it('persists separate app and receipt locales from SettingsScreen', async () => {
    useSessionStore
      .getState()
      .setSession(SEED_USERS[0]!.id, SEED_SHOPS[0]!.id);

    jest.spyOn(authRepository, 'getSessionDetails').mockResolvedValue({
      user: { ...SEED_USERS[0]!, isActive: true, deletedAt: null },
      shop: { ...SEED_SHOPS[0]!, currencyCode: 'BDT', deletedAt: null },
    });
    jest.spyOn(settingsRepository, 'getSettingsOverview').mockResolvedValue({
      shop: { ...SEED_SHOPS[0]!, currencyCode: 'BDT', deletedAt: null },
      allShops: [{ ...SEED_SHOPS[0]!, currencyCode: 'BDT', deletedAt: null }],
      config: {
        id: 'set-1',
        shopId: SEED_SHOPS[0]!.id,
        allowNegativeStock: false,
        defaultTaxPercent: 0,
        roundToTaka: true,
        receiptWidthMm: 58,
        voiceAssistantEnabled: true,
        appLocale: 'bn',
        receiptLocale: 'bn',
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
    const localeSpy = jest
      .spyOn(settingsRepository, 'updateShopLocale')
      .mockResolvedValue();

    const { result } = await renderWithProviders(<SettingsScreen />);

    expect(
      await result.findByText('ইন্টারফেস ভাষা', {}, { timeout: 4000 })
    ).toBeTruthy();
    expect(result.getByText('রসিদ ও প্রিন্টের ভাষা')).toBeTruthy();

    await fireEvent.press(result.getByText('English (ইংরেজি)'));
    await waitFor(() => {
      expect(useSessionStore.getState().locale).toBe('en');
      expect(localeSpy).toHaveBeenCalledWith(SEED_SHOPS[0]!.id, {
        appLocale: 'en',
      });
    });
    expect(await result.findByText('Receipt & Print Language')).toBeTruthy();

    await fireEvent.press(result.getByText('English Receipt'));
    await waitFor(() => {
      expect(useSessionStore.getState().receiptLocale).toBe('en');
      expect(localeSpy).toHaveBeenCalledWith(SEED_SHOPS[0]!.id, {
        receiptLocale: 'en',
      });
    });
  }, 15000);

  it('renders CustomerDetailScreen unified Khata ledger in English', async () => {
    useSessionStore.getState().setLocale('en');
    jest.spyOn(customerRepository, 'getCustomerById').mockResolvedValue({
      id: 'cust-1',
      shopId: SEED_SHOPS[0]!.id,
      name: 'রহিম স্টোর',
      phone: '01755667788',
      address: 'ঢাকা',
      notes: null,
      totalPurchasePaisa: 150000,
      totalDebitPaisa: 150000,
      totalPaidPaisa: 50000,
      currentDuePaisa: 100000,
      saleCount: 1,
      createdAt: '2026-12-20T09:00:00.000Z',
      ledgerEntries: [
        {
          id: 'led-1',
          entryType: 'KHATA_DUE',
          debitPaisa: 150000,
          creditPaisa: 0,
          runningBalancePaisa: 150000,
          referenceType: 'khata_due',
          referenceId: 'kh-1',
          paymentMethod: null,
          invoiceNo: null,
          note: 'Monthly credit groceries',
          entryDate: '2026-12-25T10:00:00.000Z',
        },
        {
          id: 'led-2',
          entryType: 'DUE_COLLECTION',
          debitPaisa: 0,
          creditPaisa: 50000,
          runningBalancePaisa: 100000,
          referenceType: 'due_collection',
          referenceId: 'col-1',
          paymentMethod: 'bkash',
          invoiceNo: null,
          note: 'Partial payment',
          entryDate: '2026-12-26T10:00:00.000Z',
        },
      ],
      paymentHistory: [],
    });

    const { result } = await renderWithProviders(<CustomerDetailScreen />);

    expect(await result.findByText('Add Due (+)')).toBeTruthy();
    expect(result.getByText('Collect Due (-)')).toBeTruthy();
    expect(result.getByText('New Khata Due')).toBeTruthy();
    expect(result.getByText('Due Collection')).toBeTruthy();
    expect(result.getAllByText('৳ 1,000.00').length).toBeGreaterThanOrEqual(1);
  });
});
