import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { cashbookRepository } from '@/features/cashbook/repository/cashbookRepository';
import { cashEntryFormSchema } from '@/features/cashbook/schemas/cashbook.schema';
import { CashbookScreen } from '@/features/cashbook/screens/CashbookScreen';
import { expenseRepository } from '@/features/expenses/repository/expenseRepository';
import {
  expenseCategoryFormSchema,
  expenseFormSchema,
} from '@/features/expenses/schemas/expense.schema';
import { ExpensesScreen } from '@/features/expenses/screens/ExpensesScreen';
import { paymentRepository } from '@/features/payments/repository/paymentRepository';
import { PaymentsScreen } from '@/features/payments/screens/PaymentsScreen';
import { reportsRepository } from '@/features/reports/repository/reportsRepository';
import { ReportsScreen } from '@/features/reports/screens/ReportsScreen';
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

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return {
    client,
    renderPromise: render(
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
    ),
  };
}

describe('Phase 6 schemas with Bengali and English digits', () => {
  it('validates expense, expense category, and cashbook entry schemas', () => {
    const exp = expenseFormSchema.parse({
      categoryId: 'cat-1',
      title: 'দোকানের বিদ্যুৎ বিল',
      amountText: '৩৮৫০.৫০',
      paymentMethod: 'bkash',
      note: 'ডিসেম্বর বিল',
    });
    expect(exp.paymentMethod).toBe('bkash');

    const cat = expenseCategoryFormSchema.parse({
      name: 'পরিবহন খরচ',
    });
    expect(cat.name).toBe('পরিবহন খরচ');

    const cash = cashEntryFormSchema.parse({
      entryType: 'CASH_IN',
      paymentMethod: 'cash',
      amountText: '৫০০০',
      categoryLabel: 'মালিকের পুঁজি জমা',
    });
    expect(cash.entryType).toBe('CASH_IN');
  });
});

describe('PaymentsScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders payment totals, accounts, and navigates on transaction tap', async () => {
    jest.spyOn(paymentRepository, 'getPaymentsOverview').mockResolvedValue({
      totalInPaisa: 120000,
      totalOutPaisa: 45000,
      netPaisa: 75000,
      accounts: [
        {
          method: 'cash',
          label: 'নগদ',
          totalInPaisa: 80000,
          totalOutPaisa: 45000,
          netPaisa: 35000,
          txCount: 2,
        },
        {
          method: 'bkash',
          label: 'বিকাশ',
          totalInPaisa: 40000,
          totalOutPaisa: 0,
          netPaisa: 40000,
          txCount: 1,
        },
      ],
      records: [
        {
          id: 'pay-1',
          partyType: 'customer',
          partyId: 'cust-1',
          partyName: 'হাজী সেলিম',
          referenceType: 'sale',
          referenceId: 'sale-9',
          direction: 'in',
          method: 'bkash',
          amountPaisa: 40000,
          note: 'বিক্রি জমা INV-0009',
          paidAt: '2026-12-30T10:00:00.000Z',
        },
      ],
    });

    const { client, renderPromise } = renderWithProviders(<PaymentsScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('বিক্রি বিল · হাজী সেলিম')).toBeTruthy();
    expect(getByText('মোট প্রাপ্ত')).toBeTruthy();
    expect(getByText('মোট প্রদান')).toBeTruthy();

    await fireEvent.press(getByText('বিক্রি বিল · হাজী সেলিম'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/sales/[id]',
      params: { id: 'sale-9' },
    });

    client.clear();
  });
});

describe('ExpensesScreen & CashbookScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders expense categories and history items cleanly', async () => {
    jest.spyOn(expenseRepository, 'getExpensesOverview').mockResolvedValue({
      preset: 'month',
      totalAmountPaisa: 385000,
      expenseCount: 1,
      topCategoryName: 'বিদ্যুৎ বিল',
      topCategoryAmountPaisa: 385000,
      categories: [
        {
          id: 'ec-1',
          shopId: 'shop-1',
          name: 'বিদ্যুৎ বিল',
          totalAmountPaisa: 385000,
          expenseCount: 1,
        },
      ],
      items: [
        {
          id: 'exp-1',
          shopId: 'shop-1',
          categoryId: 'ec-1',
          categoryName: 'বিদ্যুৎ বিল',
          title: 'দোকানের মিটার বিল',
          amountPaisa: 385000,
          paymentMethod: 'bkash',
          note: null,
          spentAt: '2026-12-30T09:00:00.000Z',
        },
      ],
    });
    jest.spyOn(expenseRepository, 'getExpenseCategories').mockResolvedValue([
      {
        id: 'ec-1',
        shopId: 'shop-1',
        name: 'বিদ্যুৎ বিল',
        totalAmountPaisa: 385000,
        expenseCount: 1,
      },
    ]);

    const { client, renderPromise } = renderWithProviders(<ExpensesScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('দোকানের মিটার বিল')).toBeTruthy();
    expect(getByText('মোট খরচ')).toBeTruthy();
    expect(getByText('খাতভিত্তিক খরচের তুলনা')).toBeTruthy();

    client.clear();
  });

  it('renders opening, closing, cash-in, cash-out and entries in CashbookScreen', async () => {
    jest.spyOn(cashbookRepository, 'getCashbookOverview').mockResolvedValue({
      preset: 'month',
      openingBalancePaisa: 500000,
      cashInPaisa: 250000,
      cashOutPaisa: 100000,
      netPeriodPaisa: 150000,
      closingBalancePaisa: 650000,
      accounts: [
        { method: 'cash', label: 'নগদ', balancePaisa: 450000 },
        { method: 'bkash', label: 'বিকাশ', balancePaisa: 200000 },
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
          entryAt: '2026-12-30T11:00:00.000Z',
        },
      ],
    });

    const { client, renderPromise } = renderWithProviders(<CashbookScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('৳ ৫,০০০.০০')).toBeTruthy();
    expect(getByText('প্রারম্ভিক ব্যালেন্স')).toBeTruthy();
    expect(getByText('সমাপনী ব্যালেন্স')).toBeTruthy();
    expect(getByText('৳ ৬,৫০০.০০')).toBeTruthy();
    expect(getByText('বিক্রি')).toBeTruthy();

    client.clear();
  });
});

describe('ReportsScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders P&L metrics and switches across product, purchase/expense, and party reports', async () => {
    jest.spyOn(reportsRepository, 'getReportsOverview').mockResolvedValue({
      preset: 'month',
      salesTotalPaisa: 900000,
      salesCount: 8,
      salesCollectedPaisa: 750000,
      salesDuePaisa: 150000,
      cogsPaisa: 620000,
      grossProfitPaisa: 280000,
      grossMarginPercent: 31.1,
      expensesTotalPaisa: 80000,
      netProfitPaisa: 200000,
      netMarginPercent: 22.2,
      purchasesTotalPaisa: 500000,
      purchasesPaidPaisa: 350000,
      purchasesDuePaisa: 150000,
      purchasesCount: 3,
      chartSeries: [
        { label: 'শনি', salesPaisa: 400000, expensePaisa: 30000 },
        { label: 'আজ', salesPaisa: 500000, expensePaisa: 50000 },
      ],
      bestSellingProducts: [
        {
          productId: 'prod-1',
          productName: 'মিনিকেট চাল (৫ কেজি)',
          baseUnit: 'বস্তা',
          soldBaseQty: 12,
          revenuePaisa: 456000,
          costPaisa: 414000,
          profitPaisa: 42000,
        },
      ],
      lowStockProducts: [
        {
          productId: 'prod-2',
          productName: 'ডাভ সাবান',
          baseUnit: 'পিস',
          currentStock: 0,
          minStock: 10,
          reorderCostPaisa: 95000,
        },
      ],
      expenseCategories: [
        {
          categoryId: 'ec-1',
          categoryName: 'দোকান ভাড়া',
          totalPaisa: 80000,
          count: 1,
        },
      ],
      customerDues: [
        {
          id: 'cust-1',
          name: 'মোঃ সাইফুল ইসলাম',
          subtitle: '01711112233',
          balancePaisa: 150000,
        },
      ],
      supplierPayables: [
        {
          id: 'sup-1',
          name: 'মেসার্স করিম ট্রেডিং',
          subtitle: 'করিম উদ্দিন',
          balancePaisa: 150000,
        },
      ],
      paymentMethods: [
        {
          method: 'cash',
          label: 'নগদ',
          totalInPaisa: 750000,
          totalOutPaisa: 350000,
          count: 5,
        },
      ],
    });

    const { client, renderPromise } = renderWithProviders(<ReportsScreen />);
    const { findByText, getAllByText, getByText } = await renderPromise;

    expect(await findByText('লাভ ও ক্ষতি বিবরণী (P&L)')).toBeTruthy();
    expect(getAllByText('৳ ২,০০০.০০').length).toBeGreaterThanOrEqual(2);

    await fireEvent.press(getByText('পণ্য ও স্টক'));
    expect(await findByText('১. মিনিকেট চাল (৫ কেজি)')).toBeTruthy();
    expect(getByText('ডাভ সাবান')).toBeTruthy();

    await fireEvent.press(getByText('ক্রয় ও খরচ'));
    expect(await findByText('খাতভিত্তিক খরচ রিপোর্ট')).toBeTruthy();

    await fireEvent.press(getByText('বাকি ও পেমেন্ট'));
    expect(await findByText('মোঃ সাইফুল ইসলাম')).toBeTruthy();
    expect(getByText('মেসার্স করিম ট্রেডিং')).toBeTruthy();

    client.clear();
  });
});
