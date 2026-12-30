import { addMinutes, startOfDay, subDays } from 'date-fns';

import type { PaymentMethodCode } from '@/lib/constants/app';
import type {
  CashbookEntryType,
  DocumentStatus,
  LedgerEntryType,
  PartyType,
  PaymentStatus,
  StockMovementType,
} from '@/lib/types/common.types';
import { convertToBaseUnitQuantity } from '@/lib/utils/calculations/inventory.calculation';
import {
  calculateDueAmountPaisa,
  derivePaymentStatus,
} from '@/lib/utils/calculations/payment.calculation';
import {
  calculateInvoiceTotals,
  calculateLineItemNetPaisa,
} from '@/lib/utils/calculations/sales.calculation';

import { SEED_SHOPS, SEED_USERS } from './authSeed';

export interface SeedCategory {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly sortOrder: number;
}

export interface SeedBrand {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
}

export interface SeedProduct {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly brandId: string;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number;
  readonly trackExpiry: boolean;
  readonly initialStock: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
}

export interface SeedProductVariant {
  readonly id: string;
  readonly productId: string;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string;
  readonly size: string | null;
  readonly color: string | null;
  readonly weight: string | null;
  readonly packaging: string | null;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
}

export interface SeedCustomer {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
}

export interface SeedSupplier {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly companyName: string;
  readonly phone: string;
  readonly address: string;
  readonly notes: string | null;
}

export interface SeedSale {
  readonly id: string;
  readonly shopId: string;
  readonly invoiceNo: string;
  readonly customerId: string | null;
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly roundOffPaisa: number;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly note: string | null;
  readonly soldBy: string;
  readonly soldAt: string;
}

export interface SeedSaleItem {
  readonly id: string;
  readonly saleId: string;
  readonly productId: string;
  readonly variantId: string | null;
  readonly productName: string;
  readonly unitName: string;
  readonly baseQuantity: number;
  readonly displayQuantity: number;
  readonly conversionFactor: number;
  readonly unitPricePaisa: number;
  readonly costPricePaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
}

export interface SeedPurchase {
  readonly id: string;
  readonly shopId: string;
  readonly invoiceNo: string;
  readonly supplierId: string;
  readonly subtotalPaisa: number;
  readonly discountPaisa: number;
  readonly taxPaisa: number;
  readonly grandTotalPaisa: number;
  readonly paidPaisa: number;
  readonly paymentStatus: PaymentStatus;
  readonly status: DocumentStatus;
  readonly note: string | null;
  readonly purchasedBy: string;
  readonly purchasedAt: string;
}

export interface SeedPurchaseItem {
  readonly id: string;
  readonly purchaseId: string;
  readonly productId: string;
  readonly variantId: string | null;
  readonly productName: string;
  readonly unitName: string;
  readonly baseQuantity: number;
  readonly displayQuantity: number;
  readonly conversionFactor: number;
  readonly unitCostPaisa: number;
  readonly discountPaisa: number;
  readonly netTotalPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
}

export interface SeedStockMovement {
  readonly id: string;
  readonly shopId: string;
  readonly productId: string;
  readonly variantId: string | null;
  readonly movementType: StockMovementType;
  readonly quantityDelta: number;
  readonly unitCostPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly note: string | null;
  readonly createdBy: string;
  readonly createdAt: string;
}

export interface SeedPayment {
  readonly id: string;
  readonly shopId: string;
  readonly partyType: PartyType | null;
  readonly partyId: string | null;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly direction: 'in' | 'out';
  readonly method: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly note: string | null;
  readonly paidAt: string;
  readonly recordedBy: string;
}

export interface SeedLedgerEntry {
  readonly id: string;
  readonly shopId: string;
  readonly partyType: PartyType;
  readonly partyId: string;
  readonly entryType: LedgerEntryType;
  readonly debitPaisa: number;
  readonly creditPaisa: number;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly note: string | null;
  readonly entryDate: string;
}

export interface SeedExpenseCategory {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
}

export interface SeedExpense {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly title: string;
  readonly amountPaisa: number;
  readonly paymentMethod: PaymentMethodCode;
  readonly note: string | null;
  readonly spentAt: string;
  readonly recordedBy: string;
}

export interface SeedCashbookEntry {
  readonly id: string;
  readonly shopId: string;
  readonly entryType: CashbookEntryType;
  readonly paymentMethod: PaymentMethodCode;
  readonly amountPaisa: number;
  readonly categoryLabel: string;
  readonly referenceType: string | null;
  readonly referenceId: string | null;
  readonly note: string | null;
  readonly entryAt: string;
  readonly recordedBy: string;
}

export interface SeedShopSettings {
  readonly id: string;
  readonly shopId: string;
  readonly allowNegativeStock: boolean;
  readonly defaultTaxPercent: number;
  readonly roundToTaka: boolean;
  readonly receiptWidthMm: 58 | 80;
  readonly voiceAssistantEnabled: boolean;
}

export interface ShopSeedDataset {
  readonly timestamp: string;
  readonly categories: readonly SeedCategory[];
  readonly brands: readonly SeedBrand[];
  readonly products: readonly SeedProduct[];
  readonly variants: readonly SeedProductVariant[];
  readonly customers: readonly SeedCustomer[];
  readonly suppliers: readonly SeedSupplier[];
  readonly purchases: readonly SeedPurchase[];
  readonly purchaseItems: readonly SeedPurchaseItem[];
  readonly sales: readonly SeedSale[];
  readonly saleItems: readonly SeedSaleItem[];
  readonly stockMovements: readonly SeedStockMovement[];
  readonly payments: readonly SeedPayment[];
  readonly ledgerEntries: readonly SeedLedgerEntry[];
  readonly expenseCategories: readonly SeedExpenseCategory[];
  readonly expenses: readonly SeedExpense[];
  readonly cashbookEntries: readonly SeedCashbookEntry[];
  readonly shopSettings: readonly SeedShopSettings[];
}

function makeUuid(prefix: string, index: number): string {
  const suffix = String(index).padStart(12, '0');
  return `${prefix}-${suffix}`;
}

export function buildShopSeedDataset(
  referenceDate: Date = new Date()
): ShopSeedDataset {
  const shop1 = SEED_SHOPS[0]!;
  const shop2 = SEED_SHOPS[1]!;
  const owner = SEED_USERS[0]!;
  const manager = SEED_USERS[1]!;
  const cashier = SEED_USERS[2]!;
  const timestamp = referenceDate.toISOString();

  const categories: SeedCategory[] = [
    { id: makeUuid('30000000-0000-4000-8000', 1), shopId: shop1.id, name: 'চাল, ডাল ও আটা', parentId: null, sortOrder: 1 },
    { id: makeUuid('30000000-0000-4000-8000', 2), shopId: shop1.id, name: 'ভোজ্যতেল ও মসলা', parentId: null, sortOrder: 2 },
    { id: makeUuid('30000000-0000-4000-8000', 3), shopId: shop1.id, name: 'দুগ্ধ ও পানীয়', parentId: null, sortOrder: 3 },
    { id: makeUuid('30000000-0000-4000-8000', 4), shopId: shop1.id, name: 'সাবান ও পরিষ্কারক', parentId: null, sortOrder: 4 },
    { id: makeUuid('30000000-0000-4000-8000', 5), shopId: shop1.id, name: 'কসমেটিকস ও স্কিনকেয়ার', parentId: null, sortOrder: 5 },
    { id: makeUuid('30000000-0000-4000-8000', 6), shopId: shop1.id, name: 'পোশাক ও ফ্যাশন', parentId: null, sortOrder: 6 },
    { id: makeUuid('30000000-0000-4000-8000', 7), shopId: shop1.id, name: 'ইলেকট্রনিক্স ও লাইটিং', parentId: null, sortOrder: 7 },
    { id: makeUuid('30000000-0000-4000-8000', 8), shopId: shop1.id, name: 'হার্ডওয়্যার ও গৃহস্থালি', parentId: null, sortOrder: 8 },
    { id: makeUuid('30000000-0000-4000-8000', 9), shopId: shop1.id, name: 'ফার্মেসি ও হেলথ কেয়ার', parentId: null, sortOrder: 9 },
    { id: makeUuid('30000000-0000-4000-8000', 10), shopId: shop2.id, name: 'কসমেটিকস ও পার্সোনাল কেয়ার', parentId: null, sortOrder: 1 },
  ];

  const brands: SeedBrand[] = [
    { id: makeUuid('40000000-0000-4000-8000', 1), shopId: shop1.id, name: 'প্রাণ (PRAN)' },
    { id: makeUuid('40000000-0000-4000-8000', 2), shopId: shop1.id, name: 'ফ্রেশ (Fresh)' },
    { id: makeUuid('40000000-0000-4000-8000', 3), shopId: shop1.id, name: 'এসিআই (ACI)' },
    { id: makeUuid('40000000-0000-4000-8000', 4), shopId: shop1.id, name: 'ইউনিলিভার' },
    { id: makeUuid('40000000-0000-4000-8000', 5), shopId: shop1.id, name: 'স্কয়ার (Square)' },
    { id: makeUuid('40000000-0000-4000-8000', 6), shopId: shop1.id, name: 'আরএফএল (RFL)' },
    { id: makeUuid('40000000-0000-4000-8000', 7), shopId: shop1.id, name: 'ওয়ালটন' },
    { id: makeUuid('40000000-0000-4000-8000', 8), shopId: shop1.id, name: 'আড়ং' },
    { id: makeUuid('40000000-0000-4000-8000', 9), shopId: shop1.id, name: 'বসুন্ধরা' },
    { id: makeUuid('40000000-0000-4000-8000', 10), shopId: shop2.id, name: 'মেরিল' },
  ];

  const c = (idx: number) => categories[idx - 1]!.id;
  const b = (idx: number) => brands[idx - 1]!.id;

  const products: SeedProduct[] = [
    { id: makeUuid('50000000-0000-4000-8000', 1), shopId: shop1.id, categoryId: c(1), brandId: b(1), name: 'মিনিকেট চাল (৫ কেজি)', sku: 'GRC-001', barcode: '890100100001', baseUnit: 'বস্তা', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 34500, sellingPricePaisa: 38000, wholesalePricePaisa: 36500, minStock: 10, trackExpiry: false, initialStock: 42, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 2), shopId: shop1.id, categoryId: c(1), brandId: b(2), name: 'ফ্রেশ আটা (২ কেজি)', sku: 'GRC-002', barcode: '890100100002', baseUnit: 'প্যাকেট', packUnit: 'কার্টন', packConversionFactor: 10, purchasePricePaisa: 10200, sellingPricePaisa: 11500, wholesalePricePaisa: 10800, minStock: 15, trackExpiry: true, initialStock: 38, batchNumber: 'FR-2611', expiryDate: '2027-06-30' },
    { id: makeUuid('50000000-0000-4000-8000', 3), shopId: shop1.id, categoryId: c(1), brandId: b(1), name: 'প্রাণ মসুর ডাল (১ কেজি)', sku: 'GRC-003', barcode: '890100100003', baseUnit: 'প্যাকেট', packUnit: 'বস্তা', packConversionFactor: 25, purchasePricePaisa: 12800, sellingPricePaisa: 14500, wholesalePricePaisa: 13600, minStock: 12, trackExpiry: true, initialStock: 28, batchNumber: 'PR-2612', expiryDate: '2027-08-15' },
    { id: makeUuid('50000000-0000-4000-8000', 4), shopId: shop1.id, categoryId: c(2), brandId: b(2), name: 'ফ্রেশ সয়াবিন তেল (৫ লিটার)', sku: 'OIL-004', barcode: '890100100004', baseUnit: 'বোতল', packUnit: 'কার্টন', packConversionFactor: 4, purchasePricePaisa: 79000, sellingPricePaisa: 84000, wholesalePricePaisa: 81500, minStock: 8, trackExpiry: true, initialStock: 22, batchNumber: 'SO-2610', expiryDate: '2027-09-20' },
    { id: makeUuid('50000000-0000-4000-8000', 5), shopId: shop1.id, categoryId: c(2), brandId: b(3), name: 'এসিআই পিওর লবণ (১ কেজি)', sku: 'OIL-005', barcode: '890100100005', baseUnit: 'প্যাকেট', packUnit: 'বস্তা', packConversionFactor: 25, purchasePricePaisa: 3400, sellingPricePaisa: 4000, wholesalePricePaisa: 3700, minStock: 20, trackExpiry: false, initialStock: 65, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 6), shopId: shop1.id, categoryId: c(2), brandId: b(5), name: 'রাঁধুনী হলুদ গুঁড়া (২০০ গ্রাম)', sku: 'SPC-006', barcode: '890100100006', baseUnit: 'প্যাকেট', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 7800, sellingPricePaisa: 9000, wholesalePricePaisa: 8400, minStock: 10, trackExpiry: true, initialStock: 30, batchNumber: 'RD-2612', expiryDate: '2027-05-10' },
    { id: makeUuid('50000000-0000-4000-8000', 7), shopId: shop1.id, categoryId: c(3), brandId: b(2), name: 'ফ্রেশ ফুল ক্রিম মিল্ক (১ লিটার)', sku: 'BEV-007', barcode: '890100100007', baseUnit: 'প্যাক', packUnit: 'কার্টন', packConversionFactor: 12, purchasePricePaisa: 9200, sellingPricePaisa: 10500, wholesalePricePaisa: 9800, minStock: 15, trackExpiry: true, initialStock: 9, batchNumber: 'MK-2612', expiryDate: '2027-03-15' },
    { id: makeUuid('50000000-0000-4000-8000', 8), shopId: shop1.id, categoryId: c(3), brandId: b(1), name: 'ইস্পাহানি মির্জাপুর চা (৪০০ গ্রাম)', sku: 'BEV-008', barcode: '890100100008', baseUnit: 'প্যাকেট', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 18500, sellingPricePaisa: 21000, wholesalePricePaisa: 19800, minStock: 10, trackExpiry: true, initialStock: 26, batchNumber: 'IS-2611', expiryDate: '2027-11-30' },
    { id: makeUuid('50000000-0000-4000-8000', 9), shopId: shop1.id, categoryId: c(3), brandId: b(2), name: 'ফ্রেশ রিফাইন্ড চিনি (১ কেজি)', sku: 'GRC-009', barcode: '890100100009', baseUnit: 'প্যাকেট', packUnit: 'বস্তা', packConversionFactor: 50, purchasePricePaisa: 11800, sellingPricePaisa: 13000, wholesalePricePaisa: 12400, minStock: 20, trackExpiry: false, initialStock: 44, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 10), shopId: shop1.id, categoryId: c(4), brandId: b(4), name: 'লাক্স সাবান (১০০ গ্রাম)', sku: 'CLN-010', barcode: '890100100010', baseUnit: 'পিস', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 4600, sellingPricePaisa: 5500, wholesalePricePaisa: 5000, minStock: 24, trackExpiry: true, initialStock: 56, batchNumber: 'LX-2610', expiryDate: '2028-01-20' },
    { id: makeUuid('50000000-0000-4000-8000', 11), shopId: shop1.id, categoryId: c(4), brandId: b(4), name: 'হুইল ওয়াশিং পাউডার (৫০০ গ্রাম)', sku: 'CLN-011', barcode: '890100100011', baseUnit: 'প্যাকেট', packUnit: 'কার্টন', packConversionFactor: 20, purchasePricePaisa: 6200, sellingPricePaisa: 7500, wholesalePricePaisa: 6800, minStock: 15, trackExpiry: false, initialStock: 34, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 12), shopId: shop1.id, categoryId: c(4), brandId: b(4), name: 'ডেটল লিকুইড হ্যান্ডওয়াশ (২০০ মিলি)', sku: 'CLN-012', barcode: '890100100012', baseUnit: 'বোতল', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 10500, sellingPricePaisa: 12500, wholesalePricePaisa: 11500, minStock: 10, trackExpiry: true, initialStock: 6, batchNumber: 'DT-2612', expiryDate: '2028-02-10' },
    { id: makeUuid('50000000-0000-4000-8000', 13), shopId: shop1.id, categoryId: c(5), brandId: b(4), name: 'সানসিল্ক শ্যাম্পু (১৮০ মিলি)', sku: 'COS-013', barcode: '890100100013', baseUnit: 'বোতল', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 17500, sellingPricePaisa: 21000, wholesalePricePaisa: 19200, minStock: 8, trackExpiry: true, initialStock: 24, batchNumber: 'SS-2611', expiryDate: '2028-04-01' },
    { id: makeUuid('50000000-0000-4000-8000', 14), shopId: shop1.id, categoryId: c(5), brandId: b(4), name: 'পন্ডস ফেস ওয়াশ (১০০ গ্রাম)', sku: 'COS-014', barcode: '890100100014', baseUnit: 'টিউব', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 21500, sellingPricePaisa: 25500, wholesalePricePaisa: 23500, minStock: 8, trackExpiry: true, initialStock: 18, batchNumber: 'PF-2611', expiryDate: '2028-03-15' },
    { id: makeUuid('50000000-0000-4000-8000', 15), shopId: shop1.id, categoryId: c(5), brandId: b(5), name: 'মেরিল পেট্রোলিয়াম জেলি (৫০ গ্রাম)', sku: 'COS-015', barcode: '890100100015', baseUnit: 'জার', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 5200, sellingPricePaisa: 6500, wholesalePricePaisa: 5800, minStock: 12, trackExpiry: true, initialStock: 40, batchNumber: 'MR-2612', expiryDate: '2028-10-01' },
    { id: makeUuid('50000000-0000-4000-8000', 16), shopId: shop1.id, categoryId: c(5), brandId: b(4), name: 'প্যারাসুট নারিকেল তেল (২০০ মিলি)', sku: 'COS-016', barcode: '890100100016', baseUnit: 'বোতল', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 11200, sellingPricePaisa: 13500, wholesalePricePaisa: 12400, minStock: 10, trackExpiry: true, initialStock: 21, batchNumber: 'PC-2611', expiryDate: '2028-06-20' },
    { id: makeUuid('50000000-0000-4000-8000', 17), shopId: shop1.id, categoryId: c(5), brandId: b(4), name: 'ডাভ ময়েশ্চারাইজিং সাবান (১০০ গ্রাম)', sku: 'COS-017', barcode: '890100100017', baseUnit: 'পিস', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 9500, sellingPricePaisa: 11500, wholesalePricePaisa: 10500, minStock: 10, trackExpiry: true, initialStock: 0, batchNumber: 'DV-2610', expiryDate: '2028-01-01' },
    { id: makeUuid('50000000-0000-4000-8000', 18), shopId: shop1.id, categoryId: c(6), brandId: b(8), name: 'কটন শার্ট (রেগুলার ফিট)', sku: 'CLT-018', barcode: '890100100018', baseUnit: 'পিস', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 62000, sellingPricePaisa: 85000, wholesalePricePaisa: 74000, minStock: 6, trackExpiry: false, initialStock: 18, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 19), shopId: shop1.id, categoryId: c(6), brandId: b(8), name: 'সাদা কটন পাঞ্জাবি', sku: 'CLT-019', barcode: '890100100019', baseUnit: 'পিস', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 88000, sellingPricePaisa: 118000, wholesalePricePaisa: 102000, minStock: 5, trackExpiry: false, initialStock: 12, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 20), shopId: shop1.id, categoryId: c(7), brandId: b(7), name: 'ওয়ালটন এলইডি বাল্ব (১২ ওয়াট)', sku: 'ELC-020', barcode: '890100100020', baseUnit: 'পিস', packUnit: 'বক্স', packConversionFactor: 10, purchasePricePaisa: 13500, sellingPricePaisa: 17500, wholesalePricePaisa: 15500, minStock: 15, trackExpiry: false, initialStock: 45, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 21), shopId: shop1.id, categoryId: c(7), brandId: b(7), name: 'মোবাইল ফাস্ট চার্জার (২০ ওয়াট)', sku: 'ELC-021', barcode: '890100100021', baseUnit: 'পিস', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 34000, sellingPricePaisa: 48000, wholesalePricePaisa: 41000, minStock: 8, trackExpiry: false, initialStock: 16, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 22), shopId: shop1.id, categoryId: c(7), brandId: b(7), name: 'মাল্টিপ্লাগ এক্সটেনশন বোর্ড (৪ পোর্ট)', sku: 'ELC-022', barcode: '890100100022', baseUnit: 'পিস', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 26000, sellingPricePaisa: 35000, wholesalePricePaisa: 30500, minStock: 6, trackExpiry: false, initialStock: 14, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 23), shopId: shop1.id, categoryId: c(8), brandId: b(6), name: 'আরএফএল প্লাস্টিক বালতি (২০ লিটার)', sku: 'HRD-023', barcode: '890100100023', baseUnit: 'পিস', packUnit: null, packConversionFactor: 1, purchasePricePaisa: 23000, sellingPricePaisa: 29500, wholesalePricePaisa: 26500, minStock: 5, trackExpiry: false, initialStock: 11, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 24), shopId: shop1.id, categoryId: c(8), brandId: b(6), name: 'সিলিকন ওয়েদারপ্রুফ তালা (৫০ মিমি)', sku: 'HRD-024', barcode: '890100100024', baseUnit: 'পিস', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 16500, sellingPricePaisa: 22000, wholesalePricePaisa: 19000, minStock: 8, trackExpiry: false, initialStock: 19, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 25), shopId: shop1.id, categoryId: c(8), brandId: b(9), name: 'বসুন্ধরা ফেসিয়াল টিস্যু বক্স', sku: 'HSE-025', barcode: '890100100025', baseUnit: 'বক্স', packUnit: 'কার্টন', packConversionFactor: 24, purchasePricePaisa: 5200, sellingPricePaisa: 6500, wholesalePricePaisa: 5800, minStock: 12, trackExpiry: false, initialStock: 36, batchNumber: null, expiryDate: null },
    { id: makeUuid('50000000-0000-4000-8000', 26), shopId: shop1.id, categoryId: c(9), brandId: b(5), name: 'নাপা ৫০০ মি.গ্রা. প্যারাসিটামল (স্ট্রিপ)', sku: 'PHM-026', barcode: '890100100026', baseUnit: 'পাতা', packUnit: 'বক্স', packConversionFactor: 50, purchasePricePaisa: 1000, sellingPricePaisa: 1200, wholesalePricePaisa: 1100, minStock: 25, trackExpiry: true, initialStock: 110, batchNumber: 'NP-2609', expiryDate: '2027-12-31' },
    { id: makeUuid('50000000-0000-4000-8000', 27), shopId: shop1.id, categoryId: c(9), brandId: b(5), name: 'অরস্যালাইন-এন (১ পিস)', sku: 'PHM-027', barcode: '890100100027', baseUnit: 'পিস', packUnit: 'বক্স', packConversionFactor: 20, purchasePricePaisa: 500, sellingPricePaisa: 600, wholesalePricePaisa: 550, minStock: 30, trackExpiry: true, initialStock: 85, batchNumber: 'OR-2611', expiryDate: '2027-10-15' },
    { id: makeUuid('50000000-0000-4000-8000', 28), shopId: shop2.id, categoryId: c(10), brandId: b(10), name: 'মেরিল বেবি লোশন (২০০ মিলি)', sku: 'SH2-028', barcode: '890100100028', baseUnit: 'বোতল', packUnit: 'ডজন', packConversionFactor: 12, purchasePricePaisa: 19500, sellingPricePaisa: 24000, wholesalePricePaisa: 21500, minStock: 8, trackExpiry: true, initialStock: 25, batchNumber: 'MB-2612', expiryDate: '2028-05-01' },
  ];

  const variants: SeedProductVariant[] = [
    { id: makeUuid('51000000-0000-4000-8000', 1), productId: products[17]!.id, name: 'নেভি ব্লু · L', sku: 'CLT-018-NV-L', barcode: '8901001000181', size: 'L', color: 'নেভি ব্লু', weight: null, packaging: 'বক্স', purchasePricePaisa: 62000, sellingPricePaisa: 85000, wholesalePricePaisa: 74000 },
    { id: makeUuid('51000000-0000-4000-8000', 2), productId: products[17]!.id, name: 'অফ-হোয়াইট · M', sku: 'CLT-018-WH-M', barcode: '8901001000182', size: 'M', color: 'অফ-হোয়াইট', weight: null, packaging: 'বক্স', purchasePricePaisa: 62000, sellingPricePaisa: 85000, wholesalePricePaisa: 74000 },
    { id: makeUuid('51000000-0000-4000-8000', 3), productId: products[9]!.id, name: 'সফট টাচ · ১০০ গ্রাম', sku: 'CLN-010-100', barcode: '8901001000101', size: null, color: 'সাদা', weight: '১০০ গ্রাম', packaging: 'প্যাক', purchasePricePaisa: 4600, sellingPricePaisa: 5500, wholesalePricePaisa: 5000 },
  ];

  const customers: SeedCustomer[] = [
    { id: makeUuid('60000000-0000-4000-8000', 1), shopId: shop1.id, name: 'মোঃ সাইফুল ইসলাম', phone: '01712345601', address: 'লালবাগ কেল্লা মোড়, ঢাকা', notes: 'নিয়মিত মাসিক বাকি ক্রেতা' },
    { id: makeUuid('60000000-0000-4000-8000', 2), shopId: shop1.id, name: 'হাজী আব্দুর রহমান', phone: '01812345602', address: 'চকবাজার, ঢাকা', notes: 'পাইকারি ক্রেতা' },
    { id: makeUuid('60000000-0000-4000-8000', 3), shopId: shop1.id, name: 'নাসরিন আক্তার', phone: '01912345603', address: 'আজিমপুর কলোনি, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 4), shopId: shop1.id, name: 'তানভীর আহমেদ', phone: '01612345604', address: 'ধানমন্ডি ১৫, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 5), shopId: shop1.id, name: 'মিসেস সালমা বেগম', phone: '01712345605', address: 'হাজারীবাগ, ঢাকা', notes: 'কসমেটিকস ক্রেতা' },
    { id: makeUuid('60000000-0000-4000-8000', 6), shopId: shop1.id, name: 'কামাল হোসেন', phone: '01812345606', address: 'কামরাঙ্গীরচর, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 7), shopId: shop1.id, name: 'ফারহানা ইয়াসমিন', phone: '01512345607', address: 'মোহাম্মদপুর, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 8), shopId: shop1.id, name: 'রফিকুল ইসলাম', phone: '01712345608', address: 'বংশাল, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 9), shopId: shop1.id, name: 'জাকিরুল হক', phone: '01912345609', address: 'ইসলামপুর, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 10), shopId: shop1.id, name: 'তাসলিমা খাতুন', phone: '01712345610', address: 'নিউ মার্কেট এলাকা, ঢাকা', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 11), shopId: shop2.id, name: 'শায়লা পারভীন', phone: '01819345611', address: 'চকবাজার, চট্টগ্রাম', notes: null },
    { id: makeUuid('60000000-0000-4000-8000', 12), shopId: shop2.id, name: 'নাঈম চৌধুরী', phone: '01719345612', address: 'আগ্রাবাদ, চট্টগ্রাম', notes: null },
  ];

  const suppliers: SeedSupplier[] = [
    { id: makeUuid('70000000-0000-4000-8000', 1), shopId: shop1.id, name: 'আলমগীর ট্রেডার্স', companyName: 'মেসার্স আলমগীর ডিস্ট্রিবিউশন', phone: '01711880001', address: 'মৌলভীবাজার পাইকারি মার্কেট, ঢাকা', notes: 'চাল ও তেল সাপ্লায়ার' },
    { id: makeUuid('70000000-0000-4000-8000', 2), shopId: shop1.id, name: 'রহমান কসমেটিক হাউস', companyName: 'রহমান এজেন্সি লি.', phone: '01811880002', address: 'চকবাজার, ঢাকা', notes: 'ইউনিলিভার ও স্কয়ার আইটেম' },
    { id: makeUuid('70000000-0000-4000-8000', 3), shopId: shop1.id, name: 'ঢাকা ইলেকট্রিক সাপ্লাই', companyName: 'ঢাকা ইলেকট্রনিক্স কর্পোরেশন', phone: '01911880003', address: 'নবাবপুর রোড, ঢাকা', notes: 'লাইটিং ও চার্জার' },
    { id: makeUuid('70000000-0000-4000-8000', 4), shopId: shop1.id, name: 'ইসলামপুর বস্ত্রালয়', companyName: 'ইসলামপুর গার্মেন্ট সাপ্লাই', phone: '01711880004', address: 'ইসলামপুর, ঢাকা', notes: 'শার্ট ও পাঞ্জাবি' },
    { id: makeUuid('70000000-0000-4000-8000', 5), shopId: shop1.id, name: 'মেডিকেয়ার ডিস্ট্রিবিউটরস', companyName: 'মেডিকেয়ার ট্রেড', phone: '01611880005', address: 'মিটফোর্ড রোড, ঢাকা', notes: 'ওটিসি আইটেম' },
    { id: makeUuid('70000000-0000-4000-8000', 6), shopId: shop1.id, name: 'বেঙ্গল প্লাস্টিক এজেন্সি', companyName: 'বেঙ্গল হোমওয়্যার', phone: '01711880006', address: 'ইমামগঞ্জ, ঢাকা', notes: 'আরএফএল ও হার্ডওয়্যার' },
    { id: makeUuid('70000000-0000-4000-8000', 7), shopId: shop2.id, name: 'কর্ণফুলী কসমেটিকস', companyName: 'কর্ণফুলী ট্রেডার্স', phone: '01819880007', address: 'রিয়াজউদ্দিন বাজার, চট্টগ্রাম', notes: null },
    { id: makeUuid('70000000-0000-4000-8000', 8), shopId: shop2.id, name: 'চট্টগ্রাম জেনারেল সাপ্লাই', companyName: 'সিটিজি ডিস্ট্রিবিউটর', phone: '01719880008', address: 'খাতুনগঞ্জ, চট্টগ্রাম', notes: null },
  ];

  const stockMovements: SeedStockMovement[] = [];
  const purchases: SeedPurchase[] = [];
  const purchaseItems: SeedPurchaseItem[] = [];
  const sales: SeedSale[] = [];
  const saleItems: SeedSaleItem[] = [];
  const payments: SeedPayment[] = [];
  const ledgerEntries: SeedLedgerEntry[] = [];
  const cashbookEntries: SeedCashbookEntry[] = [];

  // Opening cashbook entries (25 days ago)
  const openingDate = subDays(referenceDate, 25).toISOString();
  cashbookEntries.push(
    {
      id: makeUuid('c1000000-0000-4000-8000', 1),
      shopId: shop1.id,
      entryType: 'OPENING',
      paymentMethod: 'cash',
      amountPaisa: 8500000,
      categoryLabel: 'প্রারম্ভিক ক্যাশ',
      referenceType: null,
      referenceId: null,
      note: 'মাসের শুরুতে ক্যাশবক্সের জমা',
      entryAt: openingDate,
      recordedBy: owner.id,
    },
    {
      id: makeUuid('c1000000-0000-4000-8000', 2),
      shopId: shop1.id,
      entryType: 'OPENING',
      paymentMethod: 'bkash',
      amountPaisa: 2400000,
      categoryLabel: 'প্রারম্ভিক বিকাশ',
      referenceType: null,
      referenceId: null,
      note: 'দোকানের মার্চেন্ট বিকাশ ব্যালেন্স',
      entryAt: openingDate,
      recordedBy: owner.id,
    },
    {
      id: makeUuid('c1000000-0000-4000-8000', 3),
      shopId: shop2.id,
      entryType: 'OPENING',
      paymentMethod: 'cash',
      amountPaisa: 3200000,
      categoryLabel: 'প্রারম্ভিক ক্যাশ',
      referenceType: null,
      referenceId: null,
      note: 'প্রারম্ভিক ক্যাশ ব্যালেন্স',
      entryAt: openingDate,
      recordedBy: cashier.id,
    }
  );

  // Build 10 interconnected purchases covering all 28 products so stock derives cleanly from movements
  const purchaseGroups: {
    readonly supplierIdx: number;
    readonly shopId: string;
    readonly recordedBy: string;
    readonly daysAgo: number;
    readonly paidRatio: number;
    readonly method: PaymentMethodCode;
    readonly productIndices: readonly number[];
  }[] = [
      { supplierIdx: 0, shopId: shop1.id, recordedBy: owner.id, daysAgo: 20, paidRatio: 1, method: 'bank', productIndices: [0, 1, 2] },
      { supplierIdx: 0, shopId: shop1.id, recordedBy: owner.id, daysAgo: 15, paidRatio: 0.7, method: 'cash', productIndices: [3, 4, 5] },
      { supplierIdx: 0, shopId: shop1.id, recordedBy: manager.id, daysAgo: 10, paidRatio: 1, method: 'cash', productIndices: [6, 7, 8] },
      { supplierIdx: 1, shopId: shop1.id, recordedBy: manager.id, daysAgo: 14, paidRatio: 0.8, method: 'bkash', productIndices: [9, 10, 11] },
      { supplierIdx: 1, shopId: shop1.id, recordedBy: owner.id, daysAgo: 8, paidRatio: 0.6, method: 'cash', productIndices: [12, 13, 14, 15, 16] },
      { supplierIdx: 3, shopId: shop1.id, recordedBy: owner.id, daysAgo: 12, paidRatio: 0.75, method: 'bank', productIndices: [17, 18] },
      { supplierIdx: 2, shopId: shop1.id, recordedBy: manager.id, daysAgo: 6, paidRatio: 1, method: 'nagad', productIndices: [19, 20, 21] },
      { supplierIdx: 5, shopId: shop1.id, recordedBy: manager.id, daysAgo: 4, paidRatio: 0.5, method: 'cash', productIndices: [22, 23, 24] },
      { supplierIdx: 4, shopId: shop1.id, recordedBy: owner.id, daysAgo: 1, paidRatio: 1, method: 'cash', productIndices: [25, 26] },
      { supplierIdx: 6, shopId: shop2.id, recordedBy: cashier.id, daysAgo: 3, paidRatio: 1, method: 'cash', productIndices: [27] },
    ];

  let purItemSeq = 1;
  let mvSeq = 1;
  let paySeq = 1;
  let ledSeq = 1;
  let cbSeq = 4;

  purchaseGroups.forEach((group, idx) => {
    const purchaseId = makeUuid('80000000-0000-4000-8000', idx + 1);
    const purchasedAt = subDays(referenceDate, group.daysAgo).toISOString();
    const supplier = suppliers[group.supplierIdx]!;

    const groupItems: SeedPurchaseItem[] = group.productIndices.map((pIdx) => {
      const p = products[pIdx]!;
      const qty = Math.max(10, p.initialStock);
      const netTotal = calculateLineItemNetPaisa({
        quantity: qty,
        unitPricePaisa: p.purchasePricePaisa,
      });

      const itemId = makeUuid('81000000-0000-4000-8000', purItemSeq);
      purItemSeq += 1;

      stockMovements.push({
        id: makeUuid('90000000-0000-4000-8000', mvSeq++),
        shopId: group.shopId,
        productId: p.id,
        variantId: null,
        movementType: 'PURCHASE',
        quantityDelta: qty,
        unitCostPaisa: p.purchasePricePaisa,
        batchNumber: p.batchNumber,
        expiryDate: p.expiryDate,
        referenceType: 'purchase',
        referenceId: purchaseId,
        note: `ক্রয় চালান PUR-${String(idx + 1).padStart(4, '0')}`,
        createdBy: group.recordedBy,
        createdAt: purchasedAt,
      });

      return {
        id: itemId,
        purchaseId,
        productId: p.id,
        variantId: null,
        productName: p.name,
        unitName: p.baseUnit,
        baseQuantity: qty,
        displayQuantity: qty,
        conversionFactor: 1,
        unitCostPaisa: p.purchasePricePaisa,
        discountPaisa: 0,
        netTotalPaisa: netTotal,
        batchNumber: p.batchNumber,
        expiryDate: p.expiryDate,
      };
    });

    const subtotalPaisa = groupItems.reduce((s, item) => s + item.netTotalPaisa, 0);
    const grandTotalPaisa = subtotalPaisa;
    const paidPaisa =
      group.paidRatio === 1
        ? grandTotalPaisa
        : Math.round((grandTotalPaisa * group.paidRatio) / 100) * 100;
    const paymentStatus = derivePaymentStatus(grandTotalPaisa, paidPaisa);

    purchases.push({
      id: purchaseId,
      shopId: group.shopId,
      invoiceNo: `PUR-${String(idx + 1).padStart(4, '0')}`,
      supplierId: supplier.id,
      subtotalPaisa,
      discountPaisa: 0,
      taxPaisa: 0,
      grandTotalPaisa,
      paidPaisa,
      paymentStatus,
      status: 'completed',
      note: `${supplier.name} থেকে মালামাল ক্রয়`,
      purchasedBy: group.recordedBy,
      purchasedAt,
    });
    purchaseItems.push(...groupItems);

    ledgerEntries.push({
      id: makeUuid('b1000000-0000-4000-8000', ledSeq++),
      shopId: group.shopId,
      partyType: 'supplier',
      partyId: supplier.id,
      entryType: 'PURCHASE_BILL',
      debitPaisa: 0,
      creditPaisa: grandTotalPaisa,
      referenceType: 'purchase',
      referenceId: purchaseId,
      note: `ক্রয় বিল PUR-${String(idx + 1).padStart(4, '0')}`,
      entryDate: purchasedAt,
    });

    if (paidPaisa > 0) {
      const paymentId = makeUuid('a1000000-0000-4000-8000', paySeq++);
      payments.push({
        id: paymentId,
        shopId: group.shopId,
        partyType: 'supplier',
        partyId: supplier.id,
        referenceType: 'purchase',
        referenceId: purchaseId,
        direction: 'out',
        method: group.method,
        amountPaisa: paidPaisa,
        note: 'ক্রয় বাবদ পরিশোধ',
        paidAt: purchasedAt,
        recordedBy: group.recordedBy,
      });
      ledgerEntries.push({
        id: makeUuid('b1000000-0000-4000-8000', ledSeq++),
        shopId: group.shopId,
        partyType: 'supplier',
        partyId: supplier.id,
        entryType: 'PURCHASE_PAYMENT',
        debitPaisa: paidPaisa,
        creditPaisa: 0,
        referenceType: 'payment',
        referenceId: paymentId,
        note: 'ক্রয়ের বিপরীতে পরিশোধ',
        entryDate: purchasedAt,
      });
      cashbookEntries.push({
        id: makeUuid('c1000000-0000-4000-8000', cbSeq++),
        shopId: group.shopId,
        entryType: 'CASH_OUT',
        paymentMethod: group.method,
        amountPaisa: paidPaisa,
        categoryLabel: 'পণ্য ক্রয়',
        referenceType: 'purchase',
        referenceId: purchaseId,
        note: supplier.name,
        entryAt: purchasedAt,
        recordedBy: group.recordedBy,
      });
    }
  });

  const todayStart = startOfDay(referenceDate);

  const calendarSlotIso = (
    daysAgo: number,
    hour: number,
    minute = 0
  ): string => {
    if (daysAgo === 0) {
      const target = addMinutes(todayStart, hour * 60 + minute);
      if (target.getTime() <= referenceDate.getTime()) {
        return target.toISOString();
      }
      const elapsedMinutes = Math.max(
        6,
        Math.floor((referenceDate.getTime() - todayStart.getTime()) / 60_000)
      );
      const fraction = Math.min(0.92, Math.max(0.15, (hour - 8) / 12));
      const clampedMinutes = Math.max(
        1,
        Math.min(elapsedMinutes - 1, Math.round(elapsedMinutes * fraction))
      );
      return addMinutes(todayStart, clampedMinutes).toISOString();
    }
    return addMinutes(
      subDays(todayStart, daysAgo),
      hour * 60 + minute
    ).toISOString();
  };

  // Build 18 realistic sales across today, every day of the past 7 days, and earlier this month
  const saleBlueprints: {
    readonly shopId: string;
    readonly customerIdx: number | null;
    readonly soldBy: string;
    readonly daysAgo: number;
    readonly hour: number;
    readonly discountPaisa: number;
    readonly paidRatio: number;
    readonly method: PaymentMethodCode;
    readonly lines: readonly { readonly productIdx: number; readonly qty: number; readonly usePack?: boolean }[];
  }[] = [
      { shopId: shop1.id, customerIdx: 0, soldBy: owner.id, daysAgo: 0, hour: 10, discountPaisa: 500, paidRatio: 1, method: 'cash', lines: [{ productIdx: 0, qty: 2 }, { productIdx: 3, qty: 1 }, { productIdx: 4, qty: 2 }] },
      { shopId: shop1.id, customerIdx: 2, soldBy: manager.id, daysAgo: 0, hour: 13, discountPaisa: 0, paidRatio: 1, method: 'bkash', lines: [{ productIdx: 9, qty: 3 }, { productIdx: 12, qty: 1 }, { productIdx: 13, qty: 1 }] },
      { shopId: shop1.id, customerIdx: 1, soldBy: owner.id, daysAgo: 0, hour: 16, discountPaisa: 2000, paidRatio: 0.6, method: 'cash', lines: [{ productIdx: 0, qty: 4 }, { productIdx: 2, qty: 5 }, { productIdx: 8, qty: 6 }] },
      { shopId: shop1.id, customerIdx: null, soldBy: manager.id, daysAgo: 1, hour: 11, discountPaisa: 0, paidRatio: 1, method: 'nagad', lines: [{ productIdx: 19, qty: 4 }, { productIdx: 21, qty: 1 }] },
      { shopId: shop1.id, customerIdx: 3, soldBy: owner.id, daysAgo: 1, hour: 17, discountPaisa: 1000, paidRatio: 0, method: 'cash', lines: [{ productIdx: 17, qty: 1 }, { productIdx: 20, qty: 1 }] },
      { shopId: shop1.id, customerIdx: 4, soldBy: manager.id, daysAgo: 2, hour: 12, discountPaisa: 0, paidRatio: 1, method: 'bkash', lines: [{ productIdx: 14, qty: 2 }, { productIdx: 15, qty: 1 }, { productIdx: 24, qty: 3 }] },
      { shopId: shop1.id, customerIdx: 5, soldBy: owner.id, daysAgo: 2, hour: 18, discountPaisa: 500, paidRatio: 0.5, method: 'cash', lines: [{ productIdx: 1, qty: 3 }, { productIdx: 5, qty: 4 }, { productIdx: 10, qty: 2 }] },
      { shopId: shop1.id, customerIdx: null, soldBy: manager.id, daysAgo: 3, hour: 14, discountPaisa: 0, paidRatio: 1, method: 'cash', lines: [{ productIdx: 25, qty: 5 }, { productIdx: 26, qty: 10 }] },
      { shopId: shop1.id, customerIdx: 6, soldBy: owner.id, daysAgo: 3, hour: 18, discountPaisa: 1500, paidRatio: 1, method: 'card', lines: [{ productIdx: 18, qty: 1 }, { productIdx: 22, qty: 2 }] },
      { shopId: shop1.id, customerIdx: 7, soldBy: manager.id, daysAgo: 4, hour: 12, discountPaisa: 0, paidRatio: 0.4, method: 'cash', lines: [{ productIdx: 23, qty: 3 }, { productIdx: 19, qty: 2 }] },
      { shopId: shop1.id, customerIdx: 8, soldBy: owner.id, daysAgo: 5, hour: 15, discountPaisa: 0, paidRatio: 1, method: 'rocket', lines: [{ productIdx: 7, qty: 2 }, { productIdx: 6, qty: 3 }] },
      { shopId: shop1.id, customerIdx: 9, soldBy: manager.id, daysAgo: 6, hour: 16, discountPaisa: 500, paidRatio: 1, method: 'cash', lines: [{ productIdx: 11, qty: 2 }, { productIdx: 9, qty: 4 }] },
      { shopId: shop1.id, customerIdx: 0, soldBy: owner.id, daysAgo: 8, hour: 11, discountPaisa: 1000, paidRatio: 0.7, method: 'cash', lines: [{ productIdx: 0, qty: 3 }, { productIdx: 3, qty: 2 }] },
      { shopId: shop1.id, customerIdx: 1, soldBy: owner.id, daysAgo: 11, hour: 14, discountPaisa: 2500, paidRatio: 1, method: 'bank', lines: [{ productIdx: 8, qty: 5 }, { productIdx: 4, qty: 8 }] },
      { shopId: shop1.id, customerIdx: null, soldBy: manager.id, daysAgo: 13, hour: 17, discountPaisa: 0, paidRatio: 1, method: 'cash', lines: [{ productIdx: 2, qty: 3 }, { productIdx: 10, qty: 2 }] },
      { shopId: shop1.id, customerIdx: 4, soldBy: owner.id, daysAgo: 16, hour: 15, discountPaisa: 0, paidRatio: 1, method: 'bkash', lines: [{ productIdx: 13, qty: 2 }, { productIdx: 15, qty: 2 }] },
      { shopId: shop2.id, customerIdx: 10, soldBy: cashier.id, daysAgo: 0, hour: 12, discountPaisa: 0, paidRatio: 1, method: 'cash', lines: [{ productIdx: 27, qty: 2 }] },
      { shopId: shop2.id, customerIdx: 11, soldBy: cashier.id, daysAgo: 1, hour: 16, discountPaisa: 500, paidRatio: 0.5, method: 'bkash', lines: [{ productIdx: 27, qty: 3 }] },
    ];

  let saleItemSeq = 1;

  saleBlueprints.forEach((bp, idx) => {
    const saleId = makeUuid('85000000-0000-4000-8000', idx + 1);
    const soldAt = calendarSlotIso(bp.daysAgo, bp.hour, 15);
    const customer = bp.customerIdx !== null ? customers[bp.customerIdx]! : null;
    const invoiceNo = `INV-${String(idx + 1).padStart(4, '0')}`;

    const linesForTotals = bp.lines.map((line) => {
      const p = products[line.productIdx]!;
      const factor = line.usePack && p.packUnit ? p.packConversionFactor : 1;
      const unitPrice = line.usePack && p.packUnit ? p.wholesalePricePaisa * factor : p.sellingPricePaisa;
      return {
        quantity: line.qty,
        unitPricePaisa: unitPrice,
        lineDiscountPaisa: 0,
      };
    });

    const totals = calculateInvoiceTotals({
      lines: linesForTotals,
      orderDiscountMode: 'fixed',
      orderDiscountValue: bp.discountPaisa,
      taxRatePercent: 0,
      roundToTaka: false,
    });

    const paidPaisa =
      bp.paidRatio === 1
        ? totals.grandTotalPaisa
        : bp.paidRatio === 0
          ? 0
          : Math.round((totals.grandTotalPaisa * bp.paidRatio) / 100) * 100;
    const paymentStatus = derivePaymentStatus(totals.grandTotalPaisa, paidPaisa);

    sales.push({
      id: saleId,
      shopId: bp.shopId,
      invoiceNo,
      customerId: customer?.id ?? null,
      subtotalPaisa: totals.subtotalPaisa,
      discountPaisa: totals.orderDiscountPaisa,
      taxPaisa: totals.taxPaisa,
      roundOffPaisa: totals.roundOffPaisa,
      grandTotalPaisa: totals.grandTotalPaisa,
      paidPaisa,
      paymentStatus,
      status: 'completed',
      note: customer ? `${customer.name}-এর কাছে বিক্রি` : 'নগদ কাউন্টার বিক্রি',
      soldBy: bp.soldBy,
      soldAt,
    });

    bp.lines.forEach((line) => {
      const p = products[line.productIdx]!;
      const factor = line.usePack && p.packUnit ? p.packConversionFactor : 1;
      const baseQuantity = convertToBaseUnitQuantity(line.qty, factor);
      const unitPricePaisa = line.usePack && p.packUnit ? p.wholesalePricePaisa * factor : p.sellingPricePaisa;
      const netTotalPaisa = calculateLineItemNetPaisa({
        quantity: line.qty,
        unitPricePaisa,
      });

      saleItems.push({
        id: makeUuid('86000000-0000-4000-8000', saleItemSeq++),
        saleId,
        productId: p.id,
        variantId: null,
        productName: p.name,
        unitName: line.usePack && p.packUnit ? p.packUnit : p.baseUnit,
        baseQuantity,
        displayQuantity: line.qty,
        conversionFactor: factor,
        unitPricePaisa,
        costPricePaisa: p.purchasePricePaisa,
        discountPaisa: 0,
        netTotalPaisa,
      });

      stockMovements.push({
        id: makeUuid('90000000-0000-4000-8000', mvSeq++),
        shopId: bp.shopId,
        productId: p.id,
        variantId: null,
        movementType: 'SALE',
        quantityDelta: -baseQuantity,
        unitCostPaisa: p.purchasePricePaisa,
        batchNumber: p.batchNumber,
        expiryDate: p.expiryDate,
        referenceType: 'sale',
        referenceId: saleId,
        note: `বিক্রয় চালান ${invoiceNo}`,
        createdBy: bp.soldBy,
        createdAt: soldAt,
      });
    });

    if (customer) {
      ledgerEntries.push({
        id: makeUuid('b1000000-0000-4000-8000', ledSeq++),
        shopId: bp.shopId,
        partyType: 'customer',
        partyId: customer.id,
        entryType: 'SALE_CHARGE',
        debitPaisa: totals.grandTotalPaisa,
        creditPaisa: 0,
        referenceType: 'sale',
        referenceId: saleId,
        note: `বিক্রি ${invoiceNo}`,
        entryDate: soldAt,
      });
    }

    if (paidPaisa > 0) {
      const paymentId = makeUuid('a1000000-0000-4000-8000', paySeq++);
      payments.push({
        id: paymentId,
        shopId: bp.shopId,
        partyType: customer ? 'customer' : null,
        partyId: customer?.id ?? null,
        referenceType: 'sale',
        referenceId: saleId,
        direction: 'in',
        method: bp.method,
        amountPaisa: paidPaisa,
        note: `বিক্রি ${invoiceNo} আদায়`,
        paidAt: soldAt,
        recordedBy: bp.soldBy,
      });

      if (customer) {
        ledgerEntries.push({
          id: makeUuid('b1000000-0000-4000-8000', ledSeq++),
          shopId: bp.shopId,
          partyType: 'customer',
          partyId: customer.id,
          entryType: 'SALE_PAYMENT',
          debitPaisa: 0,
          creditPaisa: paidPaisa,
          referenceType: 'payment',
          referenceId: paymentId,
          note: `নগদ/পেমেন্ট আদায় (${invoiceNo})`,
          entryDate: soldAt,
        });
      }

      cashbookEntries.push({
        id: makeUuid('c1000000-0000-4000-8000', cbSeq++),
        shopId: bp.shopId,
        entryType: 'CASH_IN',
        paymentMethod: bp.method,
        amountPaisa: paidPaisa,
        categoryLabel: 'পণ্য বিক্রি',
        referenceType: 'sale',
        referenceId: saleId,
        note: customer ? customer.name : 'নগদ বিক্রি',
        entryAt: soldAt,
        recordedBy: bp.soldBy,
      });
    }
  });

  // Add 1 realistic due collection from customer 1 & 1 supplier payment to supplier 1
  const dueCollectionDate = calendarSlotIso(0, 14, 30);
  const dueCollectId = makeUuid('a1000000-0000-4000-8000', paySeq++);
  const dueCollectAmount = 50000;
  payments.push({
    id: dueCollectId,
    shopId: shop1.id,
    partyType: 'customer',
    partyId: customers[1]!.id,
    referenceType: 'due_collection',
    referenceId: dueCollectId,
    direction: 'in',
    method: 'bkash',
    amountPaisa: dueCollectAmount,
    note: 'পূর্বের বাকি থেকে আদায়',
    paidAt: dueCollectionDate,
    recordedBy: owner.id,
  });
  ledgerEntries.push({
    id: makeUuid('b1000000-0000-4000-8000', ledSeq++),
    shopId: shop1.id,
    partyType: 'customer',
    partyId: customers[1]!.id,
    entryType: 'DUE_COLLECTION',
    debitPaisa: 0,
    creditPaisa: dueCollectAmount,
    referenceType: 'payment',
    referenceId: dueCollectId,
    note: 'বাকি আদায় (বিকাশ)',
    entryDate: dueCollectionDate,
  });
  cashbookEntries.push({
    id: makeUuid('c1000000-0000-4000-8000', cbSeq++),
    shopId: shop1.id,
    entryType: 'CASH_IN',
    paymentMethod: 'bkash',
    amountPaisa: dueCollectAmount,
    categoryLabel: 'বাকি আদায়',
    referenceType: 'payment',
    referenceId: dueCollectId,
    note: customers[1]!.name,
    entryAt: dueCollectionDate,
    recordedBy: owner.id,
  });

  // Expense categories and 14 realistic shop expenses
  const expenseCategories: SeedExpenseCategory[] = [
    { id: makeUuid('d0000000-0000-4000-8000', 1), shopId: shop1.id, name: 'দোকান ভাড়া' },
    { id: makeUuid('d0000000-0000-4000-8000', 2), shopId: shop1.id, name: 'বিদ্যুৎ ও গ্যাস বিল' },
    { id: makeUuid('d0000000-0000-4000-8000', 3), shopId: shop1.id, name: 'কর্মচারী বেতন' },
    { id: makeUuid('d0000000-0000-4000-8000', 4), shopId: shop1.id, name: 'পরিবহন ও ভ্যান ভাড়া' },
    { id: makeUuid('d0000000-0000-4000-8000', 5), shopId: shop1.id, name: 'চা-নাস্তা ও আপ্যায়ন' },
    { id: makeUuid('d0000000-0000-4000-8000', 6), shopId: shop2.id, name: 'দোকান পরিচালনা খরচ' },
  ];

  const ec = (idx: number) => expenseCategories[idx - 1]!.id;

  const expenseSeeds: {
    readonly shopId: string;
    readonly categoryId: string;
    readonly title: string;
    readonly amountPaisa: number;
    readonly method: PaymentMethodCode;
    readonly daysAgo: number;
    readonly hour: number;
    readonly recordedBy: string;
  }[] = [
      { shopId: shop1.id, categoryId: ec(5), title: 'সকালের চা-নাস্তা ও পানি', amountPaisa: 18000, method: 'cash', daysAgo: 0, hour: 11, recordedBy: manager.id },
      { shopId: shop1.id, categoryId: ec(4), title: 'মালামাল ভ্যান ভাড়া', amountPaisa: 45000, method: 'cash', daysAgo: 1, hour: 15, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(5), title: 'পলিথিন ও প্যাকেজিং ব্যাগ', amountPaisa: 32000, method: 'cash', daysAgo: 2, hour: 13, recordedBy: manager.id },
      { shopId: shop1.id, categoryId: ec(4), title: 'রিকশা ও কুলি খরচ', amountPaisa: 25000, method: 'cash', daysAgo: 3, hour: 16, recordedBy: manager.id },
      { shopId: shop1.id, categoryId: ec(2), title: 'দোকানের বিদ্যুৎ বিল', amountPaisa: 385000, method: 'bkash', daysAgo: 4, hour: 11, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(2), title: 'ইন্টারনেট ও মোবাইল রিচার্জ', amountPaisa: 120000, method: 'nagad', daysAgo: 5, hour: 14, recordedBy: manager.id },
      { shopId: shop1.id, categoryId: ec(5), title: 'রসিদ প্রিন্টার থার্মাল পেপার রোল', amountPaisa: 40000, method: 'cash', daysAgo: 6, hour: 12, recordedBy: manager.id },
      { shopId: shop1.id, categoryId: ec(5), title: 'কাস্টমার আপ্যায়ন খরচ', amountPaisa: 22000, method: 'cash', daysAgo: 8, hour: 15, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(3), title: 'হেল্পার সাপ্তাহিক মজুরি', amountPaisa: 250000, method: 'cash', daysAgo: 9, hour: 18, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(3), title: 'ম্যানেজার অগ্রিম বেতন', amountPaisa: 800000, method: 'cash', daysAgo: 11, hour: 12, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(4), title: 'ট্রাক লোডিং-আনলোডিং', amountPaisa: 65000, method: 'cash', daysAgo: 13, hour: 16, recordedBy: owner.id },
      { shopId: shop1.id, categoryId: ec(1), title: 'ডিসেম্বর মাসের দোকান ভাড়া', amountPaisa: 1800000, method: 'bank', daysAgo: 16, hour: 11, recordedBy: owner.id },
      { shopId: shop2.id, categoryId: ec(6), title: 'শোরুম পরিষ্কার ও ডেকোরেশন', amountPaisa: 35000, method: 'cash', daysAgo: 0, hour: 11, recordedBy: cashier.id },
      { shopId: shop2.id, categoryId: ec(6), title: 'প্যাকেজিং ব্যাগ ও রিবন', amountPaisa: 28000, method: 'bkash', daysAgo: 2, hour: 15, recordedBy: cashier.id },
    ];

  const expenses: SeedExpense[] = expenseSeeds.map((item, idx) => {
    const expenseId = makeUuid('e0000000-0000-4000-8000', idx + 1);
    const spentAt = calendarSlotIso(item.daysAgo, item.hour, 30);

    cashbookEntries.push({
      id: makeUuid('c1000000-0000-4000-8000', cbSeq++),
      shopId: item.shopId,
      entryType: 'CASH_OUT',
      paymentMethod: item.method,
      amountPaisa: item.amountPaisa,
      categoryLabel: 'দোকানের খরচ',
      referenceType: 'expense',
      referenceId: expenseId,
      note: item.title,
      entryAt: spentAt,
      recordedBy: item.recordedBy,
    });

    return {
      id: expenseId,
      shopId: item.shopId,
      categoryId: item.categoryId,
      title: item.title,
      amountPaisa: item.amountPaisa,
      paymentMethod: item.method,
      note: null,
      spentAt,
      recordedBy: item.recordedBy,
    };
  });

  // Zero-out initial stock on Dove soap (#17, index 16) via an explicit adjustment out so it showcases "Out of Stock" cleanly while keeping purchase history intact
  const outProduct = products[16]!;
  const adjustmentDate = subDays(referenceDate, 2).toISOString();
  stockMovements.push({
    id: makeUuid('90000000-0000-4000-8000', mvSeq++),
    shopId: shop1.id,
    productId: outProduct.id,
    variantId: null,
    movementType: 'ADJUSTMENT_OUT',
    quantityDelta: -10,
    unitCostPaisa: outProduct.purchasePricePaisa,
    batchNumber: outProduct.batchNumber,
    expiryDate: outProduct.expiryDate,
    referenceType: 'adjustment',
    referenceId: makeUuid('99000000-0000-4000-8000', 1),
    note: 'ড্যামেজ/মেয়াদ যাচাইয়ে স্টক সমন্বয়',
    createdBy: manager.id,
    createdAt: adjustmentDate,
  });

  // Sanity helper to keep due math explicitly referenced for verification
  void calculateDueAmountPaisa(0, 0);

  const shopSettings: SeedShopSettings[] = [
    {
      id: makeUuid('f0000000-0000-4000-8000', 1),
      shopId: shop1.id,
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: false,
      receiptWidthMm: 58,
      voiceAssistantEnabled: true,
    },
    {
      id: makeUuid('f0000000-0000-4000-8000', 2),
      shopId: shop2.id,
      allowNegativeStock: false,
      defaultTaxPercent: 0,
      roundToTaka: false,
      receiptWidthMm: 80,
      voiceAssistantEnabled: true,
    },
  ];

  return {
    timestamp,
    categories,
    brands,
    products,
    variants,
    customers,
    suppliers,
    purchases,
    purchaseItems,
    sales,
    saleItems,
    stockMovements,
    payments,
    ledgerEntries,
    expenseCategories,
    expenses,
    cashbookEntries,
    shopSettings,
  };
}
