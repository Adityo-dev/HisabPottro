import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBarChart } from '@/components';
import { authRepository } from '@/features/auth/repository/authRepository';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import type { DashboardSummary } from '@/features/dashboard/types/dashboard.types';
import { useSessionStore } from '@/lib/stores/session.store';
import { AppThemeProvider } from '@/lib/theme';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
  }),
}));

const MOCK_SUMMARY: DashboardSummary = {
  periodSalesPaisa: 125000,
  periodSalesCount: 4,
  periodCollectedPaisa: 100000,
  periodDueSalesPaisa: 25000,
  periodPurchasesPaisa: 75000,
  periodExpensesPaisa: 12000,
  periodNetProfitPaisa: 28000,
  totalCashPaisa: 250000,
  cashAccounts: [
    { method: 'cash', label: 'নগদ', balancePaisa: 200000 },
    { method: 'bkash', label: 'বিকাশ', balancePaisa: 50000 },
  ],
  customerReceivablesPaisa: 45000,
  supplierPayablesPaisa: 30000,
  totalProductsCount: 28,
  lowStockCount: 2,
  outOfStockCount: 1,
  lowStockProducts: [
    {
      id: 'prod-1',
      name: 'ডাভ ময়েশ্চারাইজিং সাবান',
      baseUnit: 'পিস',
      currentStock: 0,
      minStock: 10,
      sellingPricePaisa: 11500,
    },
  ],
  topCustomerDues: [
    {
      id: 'cust-1',
      name: 'মোঃ সাইফুল ইসলাম',
      phone: '01712345601',
      duePaisa: 45000,
    },
  ],
  chartPoints: [
    { dateKey: '2026-12-24', label: 'বৃহঃ', salesPaisa: 80000, expensePaisa: 10000 },
    { dateKey: '2026-12-25', label: 'আজ', salesPaisa: 125000, expensePaisa: 12000 },
  ],
  recentTransactions: [
    {
      id: 'tx-1',
      kind: 'sale',
      title: 'বিক্রি · মোঃ সাইফুল ইসলাম',
      subtitle: 'INV-0001 · ২৫ ডিসে',
      amountPaisa: 125000,
      isInflow: true,
      paymentStatus: 'paid',
      occurredAt: '2026-12-25T10:00:00.000Z',
    },
  ],
  recentActivity: [
    {
      id: 'act-1',
      title: 'মিনিকেট চাল (৫ কেজি)',
      detail: 'বিক্রি আউট (-২ বস্তা) · ২৫ ডিসে',
      occurredAt: '2026-12-25T10:00:00.000Z',
      tone: 'negative',
    },
  ],
};

async function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  const result = await render(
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
  return { client, ...result };
}

describe('DashboardScreen and AppBarChart', () => {
  afterEach(() => {
    useSessionStore.getState().clearSession();
    jest.restoreAllMocks();
  });

  it('renders AppBarChart labels and legend cleanly', async () => {
    const { getByText, client } = await renderWithProviders(
      <AppBarChart
        data={[
          { label: 'শনি', primaryValue: 40000, secondaryValue: 10000 },
          { label: 'আজ', primaryValue: 85000, secondaryValue: 15000 },
        ]}
        primaryLabel="বিক্রি"
        secondaryLabel="খরচ"
      />
    );

    expect(getByText('বিক্রি')).toBeTruthy();
    expect(getByText('খরচ')).toBeTruthy();
    expect(getByText('শনি')).toBeTruthy();
    expect(getByText('আজ')).toBeTruthy();
    client.clear();
  });

  it('renders KPIs, chart, low stock, recent transactions, and opens interactive sheets', async () => {
    jest
      .spyOn(dashboardRepository, 'getSummary')
      .mockResolvedValue(MOCK_SUMMARY);

    const { findByText, getByRole, getByText, unmount, client } =
      await renderWithProviders(<DashboardScreen />);

    expect(await findByText('বিক্রি · মোঃ সাইফুল ইসলাম')).toBeTruthy();
    expect(getByText('হিসাবপত্তর')).toBeTruthy();
    expect(getByText('৳ ••••••')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'টাকা দেখান' }));
    expect(getByText('৳ ২,৫০০.০০')).toBeTruthy();
    expect(getByText('ডাভ ময়েশ্চারাইজিং সাবান')).toBeTruthy();
    expect(getByText('গত ৭ দিনের বিক্রি ও খরচ')).toBeTruthy();

    await fireEvent.press(getByText('মোট ক্যাশ ও অ্যাকাউন্ট স্থিতি'));
    expect(getByText('ক্যাশ ও অ্যাকাউন্ট ব্যালেন্স')).toBeTruthy();
    expect(getByText('বিকাশ')).toBeTruthy();

    await fireEvent.press(getByText('বিক্রি · মোঃ সাইফুল ইসলাম'));
    expect(getByText('বিক্রয় চালান')).toBeTruthy();

    await unmount();
    client.clear();
  });

  it('shows shop name and owner role cleanly in header without extra badges', async () => {
    jest
      .spyOn(dashboardRepository, 'getSummary')
      .mockResolvedValue(MOCK_SUMMARY);
    jest.spyOn(authRepository, 'getSessionDetails').mockResolvedValue({
      shop: {
        id: 'shop-1',
        name: 'মা-বাবা এন্টারপ্রাইজ',
        businessType: 'মুদি ও সাধারণ ব্যবসা',
        phone: '01711112233',
        address: 'ঢাকা',
        currencyCode: 'BDT',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
      },
      user: {
        id: 'user-1',
        shopId: 'shop-1',
        fullName: 'মোঃ করিম উদ্দিন',
        phone: '01711112233',
        role: 'owner',
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        deletedAt: null,
      },
    });
    useSessionStore.getState().setSession('user-1', 'shop-1');

    const { findByText, getByText, queryByText, unmount, client } =
      await renderWithProviders(<DashboardScreen />);

    expect(await findByText('মা-বাবা এন্টারপ্রাইজ')).toBeTruthy();
    expect(getByText('মোঃ করিম উদ্দিন · মালিক')).toBeTruthy();
    expect(queryByText('লাইভ খাতা')).toBeNull();

    await unmount();
    client.clear();
  });
});
