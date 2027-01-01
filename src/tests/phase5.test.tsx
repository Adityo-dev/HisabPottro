import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  buildInitialPaymentLine,
  MultiPaymentEditor,
  PaymentMethodSelector,
} from '@/components';
import { categoryRepository } from '@/features/categories/repository/categoryRepository';
import {
  addDueFormSchema,
  customerFormSchema,
  dueCollectionFormSchema,
} from '@/features/customers/schemas/customer.schema';
import { customerRepository } from '@/features/customers/repository/customerRepository';
import { DueCollectionSheet } from '@/features/customers/components/DueCollectionSheet';
import { CustomerDetailScreen } from '@/features/customers/screens/CustomerDetailScreen';
import { SupplierPaymentSheet } from '@/features/suppliers/components/SupplierPaymentSheet';
import { PartiesScreen } from '@/features/customers/screens/PartiesScreen';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import {
  stockAdjustmentFormSchema,
  stockTransferFormSchema,
} from '@/features/inventory/schemas/inventory.schema';
import { InventoryScreen } from '@/features/inventory/screens/InventoryScreen';
import { purchaseRepository } from '@/features/purchases/repository/purchaseRepository';
import { purchaseReturnFormSchema } from '@/features/purchases/schemas/purchase.schema';
import { PurchaseListScreen } from '@/features/purchases/screens/PurchaseListScreen';
import { salesRepository } from '@/features/sales/repository/salesRepository';
import { saleReturnFormSchema } from '@/features/sales/schemas/sales.schema';
import { SalesScreen } from '@/features/sales/screens/SalesScreen';
import { supplierRepository } from '@/features/suppliers/repository/supplierRepository';
import {
  supplierFormSchema,
  supplierPaymentFormSchema,
} from '@/features/suppliers/schemas/supplier.schema';
import { useCartStore } from '@/lib/stores/cart.store';
import { AppThemeProvider } from '@/lib/theme';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: mockPush,
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: () => ({ id: 'test-id' }),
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

describe('Phase 5 schemas with Bengali and English digits', () => {
  it('validates inventory, customer, supplier, and return schemas', () => {
    const adj = stockAdjustmentFormSchema.parse({
      direction: 'in',
      unitMode: 'pack',
      quantityText: '৫',
      unitCostText: '১২০.৫০',
      note: 'গুদামে পাওয়া নতুন মাল',
    });
    expect(adj.quantityText).toBe('৫');

    const tr = stockTransferFormSchema.parse({
      targetType: 'internal_location',
      targetLocationLabel: '২য় তলা গুদাম',
      unitMode: 'base',
      quantityText: '১২',
      note: 'শাখা ট্রান্সফার',
    });
    expect(tr.targetLocationLabel).toBe('২য় তলা গুদাম');

    const cust = customerFormSchema.parse({
      name: 'মো. রফিকুল ইসলাম',
      phone: '০১৭১১১২২৩৩৪',
      address: 'চকবাজার, ঢাকা',
      openingDueText: '৫০০',
    });
    expect(cust.name).toBe('মো. রফিকুল ইসলাম');

    const due = dueCollectionFormSchema.parse({
      method: 'bkash',
      amountText: '২৫০.০০',
      note: 'বাকি জমা',
    });
    expect(due.method).toBe('bkash');

    const sup = supplierFormSchema.parse({
      name: 'আনোয়ার হোসেন',
      companyName: 'আনোয়ার ট্রেডার্স',
      phone: '01819001122',
      address: 'খাতুনগঞ্জ, চট্টগ্রাম',
      openingPayableText: '১২০০',
    });
    expect(sup.companyName).toBe('আনোয়ার ট্রেডার্স');

    const supPay = supplierPaymentFormSchema.parse({
      method: 'bank',
      amountText: '১০০০',
    });
    expect(supPay.method).toBe('bank');

    const saleRet = saleReturnFormSchema.parse({
      cashRefundText: '১৫০',
      refundMethod: 'cash',
      note: 'মেয়াদ কম থাকায় ফেরত',
    });
    expect(saleRet.refundMethod).toBe('cash');

    const purRet = purchaseReturnFormSchema.parse({
      cashRefundText: '0',
      refundMethod: 'nagad',
      note: 'প্যাকেট ছেঁড়া',
    });
    expect(purRet.refundMethod).toBe('nagad');
  });
});

describe('useCartStore POS draft & unit conversion', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('adds items, toggles pack/base units, and applies order discounts', () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: 'prod-1',
      variantId: null,
      name: 'লাক্স সাবান',
      baseUnit: 'পিস',
      packUnit: 'ডজন',
      packConversionFactor: 12,
      unitMode: 'base',
      unitName: 'পিস',
      quantity: 2,
      unitPricePaisa: 5500,
      baseUnitSellingPricePaisa: 5500,
      baseUnitCostPricePaisa: 4600,
      availableBaseStock: 50,
      discountPaisa: 0,
    });

    expect(useCartStore.getState().items).toHaveLength(1);
    store.toggleItemUnit('prod-1', null);
    const toggled = useCartStore.getState().items[0]!;
    expect(toggled.unitMode).toBe('pack');
    expect(toggled.unitName).toBe('ডজন');
    expect(toggled.unitPricePaisa).toBe(5500 * 12);

    store.updateQuantity('prod-1', null, 3);
    expect(useCartStore.getState().items[0]!.quantity).toBe(3);

    store.setOrderDiscount('percent', 10);
    expect(useCartStore.getState().orderDiscountMode).toBe('percent');
    expect(useCartStore.getState().orderDiscountValue).toBe(10);
  });
});

describe('PaymentMethodSelector & MultiPaymentEditor', () => {
  it('allows switching payment methods and quick payment modes', async () => {
    const onSelectMethod = jest.fn();
    const { client, renderPromise } = renderWithProviders(
      <PaymentMethodSelector value="cash" onChange={onSelectMethod} />
    );
    const { getByText } = await renderPromise;

    await fireEvent.press(getByText('বিকাশ'));
    expect(onSelectMethod).toHaveBeenCalledWith('bkash');
    client.clear();

    const onLinesChange = jest.fn();
    const { client: c2, renderPromise: rp2 } = renderWithProviders(
      <MultiPaymentEditor
        grandTotalPaisa={10000}
        lines={[buildInitialPaymentLine(10000, 'cash')]}
        onChangeLines={onLinesChange}
      />
    );
    const view2 = await rp2;
    await fireEvent.press(view2.getByText('সম্পূর্ণ বাকি'));
    expect(onLinesChange).toHaveBeenCalledWith([
      { id: 'pay-line-1', method: 'cash', amountText: '0' },
    ]);
    c2.clear();
  });
});

describe('InventoryScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders inventory valuation and switches to movement history', async () => {
    jest.spyOn(inventoryRepository, 'getInventoryOverview').mockResolvedValue({
      valuation: {
        totalProducts: 1,
        totalUnits: 25,
        lowStockCount: 1,
        outOfStockCount: 0,
        expiringSoonCount: 0,
        totalCostValuePaisa: 850000,
        totalSellingValuePaisa: 950000,
        potentialProfitPaisa: 100000,
      },
      items: [
        {
          id: 'p-1',
          shopId: 'shop-1',
          categoryName: 'চাল ও ডাল',
          brandName: 'প্রাণ',
          name: 'মিনিকেট চাল (৫ কেজি)',
          sku: 'GRC-001',
          barcode: '890100100001',
          baseUnit: 'বস্তা',
          packUnit: null,
          packConversionFactor: 1,
          purchasePricePaisa: 34000,
          sellingPricePaisa: 38000,
          minStock: 30,
          trackExpiry: false,
          currentStock: 25,
          stockValueCostPaisa: 850000,
          stockValueSellingPaisa: 950000,
          nearestExpiryDate: null,
          nearestBatchNumber: null,
        },
      ],
    });
    jest.spyOn(inventoryRepository, 'getMovementHistory').mockResolvedValue([
      {
        id: 'm-1',
        productId: 'p-1',
        productName: 'মিনিকেট চাল (৫ কেজি)',
        baseUnit: 'বস্তা',
        movementType: 'PURCHASE',
        quantityDelta: 25,
        unitCostPaisa: 34000,
        batchNumber: null,
        expiryDate: null,
        referenceType: 'purchase',
        referenceId: 'pur-1',
        note: 'ক্রয় চালান PUR-0001',
        createdAt: '2026-12-28T09:00:00.000Z',
      },
    ]);
    jest.spyOn(inventoryRepository, 'getOtherShops').mockResolvedValue([]);

    const { client, renderPromise } = renderWithProviders(<InventoryScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('মিনিকেট চাল (৫ কেজি)')).toBeTruthy();
    expect(getByText('ক্রয়মূল্যে স্টক ভ্যালু')).toBeTruthy();

    await fireEvent.press(getByText('মুভমেন্ট ইতিহাস'));
    expect(await findByText('ক্রয় চালান PUR-0001')).toBeTruthy();

    client.clear();
  });
});

describe('PartiesScreen', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders customers & suppliers tabs and navigates to detail ledger', async () => {
    jest.spyOn(customerRepository, 'getCustomers').mockResolvedValue([
      {
        id: 'cust-1',
        shopId: 'shop-1',
        name: 'হাজী সেলিম মিয়া',
        phone: '01712345678',
        address: 'চকবাজার',
        notes: null,
        totalPurchasePaisa: 120000,
        totalPaidPaisa: 80000,
        currentDuePaisa: 40000,
        saleCount: 3,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ]);
    jest.spyOn(supplierRepository, 'getSuppliers').mockResolvedValue([
      {
        id: 'sup-1',
        shopId: 'shop-1',
        name: 'আব্দুল করিম',
        companyName: 'মেসার্স করিম ট্রেডিং',
        phone: '01811223344',
        address: 'মৌলভীবাজার',
        notes: null,
        totalPurchasePaisa: 250000,
        totalPaidPaisa: 200000,
        currentPayablePaisa: 50000,
        purchaseCount: 2,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ]);

    const { client, renderPromise } = renderWithProviders(<PartiesScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('হাজী সেলিম মিয়া')).toBeTruthy();

    await fireEvent.press(getByText('খাতা দেখুন'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/customers/[id]',
      params: { id: 'cust-1' },
    });

    await fireEvent.press(getByText('সাপ্লায়ার'));
    expect(await findByText('মেসার্স করিম ট্রেডিং')).toBeTruthy();

    client.clear();
  });
});

describe('SalesScreen & PurchaseListScreen', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mockPush.mockClear();
  });

  it('adds item to POS cart and opens sales history', async () => {
    jest.spyOn(salesRepository, 'getShopCheckoutSettings').mockResolvedValue({
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: false,
      receiptWidthMm: 58,
    });
    jest.spyOn(categoryRepository, 'list').mockResolvedValue([]);
    jest.spyOn(salesRepository, 'getPosProducts').mockResolvedValue([
      {
        id: 'prod-1',
        categoryId: 'cat-1',
        categoryName: 'সাবান ও শ্যাম্পু',
        name: 'লাক্স সাবান ১০০ গ্রাম',
        sku: 'LUX-100',
        barcode: '890100100010',
        baseUnit: 'পিস',
        packUnit: 'ডজন',
        packConversionFactor: 12,
        purchasePricePaisa: 4600,
        sellingPricePaisa: 5500,
        wholesalePricePaisa: 5000,
        minStock: 10,
        currentStock: 40,
      },
    ]);
    jest.spyOn(salesRepository, 'getSalesHistory').mockResolvedValue([
      {
        id: 'sale-1',
        invoiceNo: 'INV-0001',
        customerId: null,
        customerName: 'নগদ কাস্টমার',
        grandTotalPaisa: 5500,
        paidPaisa: 5500,
        duePaisa: 0,
        paymentStatus: 'paid',
        status: 'completed',
        itemCount: 1,
        soldAt: '2026-12-28T10:00:00.000Z',
      },
    ]);
    jest.spyOn(customerRepository, 'getCustomers').mockResolvedValue([]);

    const { client, renderPromise } = renderWithProviders(<SalesScreen />);
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('লাক্স সাবান ১০০ গ্রাম')).toBeTruthy();

    await fireEvent.press(getByText('যোগ করুন'));
    expect(await findByText('১টি পণ্য নির্বাচিত')).toBeTruthy();

    await fireEvent.press(getByText('বিক্রয় তালিকা'));
    expect(await findByText('INV-0001 · নগদ কাস্টমার')).toBeTruthy();

    client.clear();
  });

  it('renders PurchaseListScreen and navigates to new purchase & detail', async () => {
    jest.spyOn(purchaseRepository, 'getPurchasesHistory').mockResolvedValue([
      {
        id: 'pur-1',
        invoiceNo: 'PUR-0001',
        supplierId: 'sup-1',
        supplierName: 'আনোয়ার হোসেন',
        companyName: 'আনোয়ার ট্রেডার্স',
        grandTotalPaisa: 340000,
        paidPaisa: 200000,
        payablePaisa: 140000,
        paymentStatus: 'partial',
        status: 'completed',
        itemCount: 2,
        purchasedAt: '2026-12-28T08:00:00.000Z',
      },
    ]);

    const { client, renderPromise } = renderWithProviders(
      <PurchaseListScreen />
    );
    const { findByText, getByText } = await renderPromise;

    expect(await findByText('PUR-0001 · আনোয়ার ট্রেডার্স')).toBeTruthy();

    await fireEvent.press(getByText('PUR-0001 · আনোয়ার ট্রেডার্স'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/purchases/[id]',
      params: { id: 'pur-1' },
    });

    await fireEvent.press(getByText('নতুন ক্রয়'));
    expect(mockPush).toHaveBeenCalledWith('/purchases/new');

    client.clear();
  });
});

describe('Unified Customer Khata (CustomerDetailScreen)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows all credit-taken, payment, and prior balance entries in one single list and records new due & collection', async () => {
    const addDueParsed = addDueFormSchema.parse({
      amountText: '৩৫০',
      note: 'চাল ও তেল বাকি',
    });
    expect(addDueParsed.amountText).toBe('৩৫০');

    jest.spyOn(customerRepository, 'getCustomerById').mockResolvedValue({
      id: 'test-id',
      shopId: 'shop-1',
      name: 'রফিকুল ইসলাম',
      phone: '01799887766',
      address: 'মিরপুর ২',
      notes: null,
      totalPurchasePaisa: 65000,
      totalDebitPaisa: 115000,
      totalPaidPaisa: 30000,
      currentDuePaisa: 85000,
      saleCount: 1,
      createdAt: '2026-12-01T08:00:00.000Z',
      ledgerEntries: [
        {
          id: 'le-4',
          entryType: 'SALE_CHARGE',
          debitPaisa: 45000,
          creditPaisa: 0,
          runningBalancePaisa: 85000,
          referenceType: 'sale',
          referenceId: 'sale-9',
          invoiceNo: 'INV-009',
          note: 'বিক্রয় বিল বাকি',
          entryDate: '2026-12-30T11:00:00.000Z',
        },
        {
          id: 'le-3',
          entryType: 'DUE_COLLECTION',
          debitPaisa: 0,
          creditPaisa: 30000,
          runningBalancePaisa: 40000,
          referenceType: 'payment',
          referenceId: 'pay-3',
          paymentMethod: 'bkash',
          note: 'বিকাশে আংশিক শোধ',
          entryDate: '2026-12-28T15:00:00.000Z',
        },
        {
          id: 'le-2',
          entryType: 'KHATA_DUE',
          debitPaisa: 20000,
          creditPaisa: 0,
          runningBalancePaisa: 70000,
          referenceType: 'khata_due',
          referenceId: 'kd-2',
          note: 'পরবর্তীতে চিনি ও ডাল বাকি',
          entryDate: '2026-12-25T10:00:00.000Z',
        },
        {
          id: 'le-1',
          entryType: 'OPENING_BALANCE',
          debitPaisa: 50000,
          creditPaisa: 0,
          runningBalancePaisa: 50000,
          referenceType: 'opening',
          referenceId: 'test-id',
          note: 'পূর্বের বাকি হিসাব',
          entryDate: '2026-12-01T08:00:00.000Z',
        },
      ],
      paymentHistory: [],
    });

    const addDueSpy = jest
      .spyOn(customerRepository, 'addCustomerDue')
      .mockResolvedValue('kd-new');

    const { client, renderPromise } = renderWithProviders(
      <CustomerDetailScreen />
    );
    const { findByText, getByPlaceholderText, getByText, queryByText } =
      await renderPromise;

    expect(await findByText('সম্পূর্ণ লেনদেনের খাতা')).toBeTruthy();
    expect(queryByText('পেমেন্ট ইতিহাস')).toBeNull();
    expect(getByText('পূর্বের জের')).toBeTruthy();
    expect(getByText('খাতায় নতুন বাকি')).toBeTruthy();
    expect(getByText('বিকাশ')).toBeTruthy();
    expect(getByText('INV-009')).toBeTruthy();

    await fireEvent.press(getByText('বাকি দিলাম (+)'));
    const amountInput = await findByText('নতুন বাকির পরিমাণ (টাকা)');
    expect(amountInput).toBeTruthy();

    await fireEvent.changeText(getByPlaceholderText('০.০০'), '৩৫০');
    await fireEvent.changeText(
      getByPlaceholderText('যেমন: মিনিকেট চাল ৫ কেজি ও সয়াবিন তেল'),
      'চাল ৫ কেজি'
    );
    await fireEvent.press(getByText('বাকি খাতায় তুলুন'));

    await waitFor(() => {
      expect(addDueSpy).toHaveBeenCalledWith(expect.any(String), {
        customerId: 'test-id',
        amountPaisa: 35000,
        note: 'চাল ৫ কেজি',
      });
    });

    client.clear();
  });

  it('blocks over-collection on DueCollectionSheet and over-payment on SupplierPaymentSheet when amount exceeds balance', async () => {
    const collectSpy = jest
      .spyOn(customerRepository, 'collectDue')
      .mockResolvedValue('pay-x');
    const paySupplierSpy = jest
      .spyOn(supplierRepository, 'paySupplier')
      .mockResolvedValue('spay-x');

    const customerUi = renderWithProviders(
      <DueCollectionSheet
        visible
        initialMode="collect"
        customer={{
          id: 'c-500',
          shopId: 's-1',
          name: 'মো. রফিক',
          phone: '01711111111',
          address: 'মিরপুর',
          notes: null,
          totalPurchasePaisa: 100000,
          totalPaidPaisa: 50000,
          currentDuePaisa: 50000, // 500 Tk due
          saleCount: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
        }}
        onClose={() => undefined}
      />
    );

    const custScreen = await customerUi.renderPromise;
    await fireEvent.changeText(custScreen.getByPlaceholderText('০.০০'), '1000');
    expect(
      await custScreen.findByText(/বর্তমান বকেয়া .*বেশি আদায় করা যাবে না/)
    ).toBeTruthy();
    await fireEvent.press(custScreen.getByText('আদায় নিশ্চিত করুন'));
    expect(collectSpy).not.toHaveBeenCalled();
    customerUi.client.clear();

    const supplierUi = renderWithProviders(
      <SupplierPaymentSheet
        visible
        supplier={{
          id: 'sup-500',
          shopId: 's-1',
          name: 'করিম',
          companyName: 'করিম ট্রেডার্স',
          phone: '01811111111',
          address: 'চকবাজার',
          notes: null,
          totalPurchasePaisa: 100000,
          totalPaidPaisa: 50000,
          currentPayablePaisa: 50000, // 500 Tk payable
          purchaseCount: 2,
          createdAt: '2026-12-01T00:00:00.000Z',
        }}
        onClose={() => undefined}
      />
    );

    const supScreen = await supplierUi.renderPromise;
    await fireEvent.changeText(supScreen.getByPlaceholderText('০.০০'), '1000');
    expect(
      await supScreen.findByText(/বর্তমান দেনা .*বেশি পরিশোধ করা যাবে না/)
    ).toBeTruthy();
    await fireEvent.press(supScreen.getByText('পরিশোধ নিশ্চিত করুন'));
    expect(paySupplierSpy).not.toHaveBeenCalled();
    supplierUi.client.clear();
  });
});
