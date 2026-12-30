import { subDays } from 'date-fns';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { buildShopSeedDataset } from '@/data/shopSeed';
import { formatIsoDateKey } from '@/lib/utils/date';

describe('Bangladeshi demo seed data integrity', () => {
  const dataset = buildShopSeedDataset(new Date('2026-12-25T12:00:00.000Z'));

  it('contains 20-30 curated Bangladeshi products and realistic categories/brands', () => {
    expect(dataset.products.length).toBeGreaterThanOrEqual(20);
    expect(dataset.products.length).toBeLessThanOrEqual(30);
    expect(dataset.categories.length).toBeGreaterThanOrEqual(8);
    expect(dataset.brands.length).toBeGreaterThanOrEqual(8);

    for (const product of dataset.products) {
      expect(product.name).not.toMatch(/Product \d|Test Item|Lorem ipsum/i);
      expect(Number.isSafeInteger(product.purchasePricePaisa)).toBe(true);
      expect(Number.isSafeInteger(product.sellingPricePaisa)).toBe(true);
    }
  });

  it('maintains valid foreign key references across all seed entities', () => {
    const shopIds = new Set(SEED_SHOPS.map((s) => s.id));
    const userIds = new Set(SEED_USERS.map((u) => u.id));
    const categoryIds = new Set(dataset.categories.map((c) => c.id));
    const brandIds = new Set(dataset.brands.map((b) => b.id));
    const productIds = new Set(dataset.products.map((p) => p.id));
    const customerIds = new Set(dataset.customers.map((c) => c.id));
    const supplierIds = new Set(dataset.suppliers.map((s) => s.id));
    const saleIds = new Set(dataset.sales.map((s) => s.id));
    const purchaseIds = new Set(dataset.purchases.map((p) => p.id));
    const expenseCatIds = new Set(dataset.expenseCategories.map((ec) => ec.id));

    for (const p of dataset.products) {
      expect(shopIds.has(p.shopId)).toBe(true);
      expect(categoryIds.has(p.categoryId)).toBe(true);
      expect(brandIds.has(p.brandId)).toBe(true);
    }

    for (const sale of dataset.sales) {
      expect(shopIds.has(sale.shopId)).toBe(true);
      expect(userIds.has(sale.soldBy)).toBe(true);
      if (sale.customerId) {
        expect(customerIds.has(sale.customerId)).toBe(true);
      }
      expect(sale.grandTotalPaisa).toBe(
        sale.subtotalPaisa - sale.discountPaisa + sale.taxPaisa + sale.roundOffPaisa
      );
      expect(sale.paidPaisa).toBeLessThanOrEqual(sale.grandTotalPaisa);
    }

    for (const item of dataset.saleItems) {
      expect(saleIds.has(item.saleId)).toBe(true);
      expect(productIds.has(item.productId)).toBe(true);
    }

    for (const pur of dataset.purchases) {
      expect(shopIds.has(pur.shopId)).toBe(true);
      expect(supplierIds.has(pur.supplierId)).toBe(true);
      expect(userIds.has(pur.purchasedBy)).toBe(true);
    }

    for (const pItem of dataset.purchaseItems) {
      expect(purchaseIds.has(pItem.purchaseId)).toBe(true);
      expect(productIds.has(pItem.productId)).toBe(true);
    }

    for (const exp of dataset.expenses) {
      expect(shopIds.has(exp.shopId)).toBe(true);
      expect(expenseCatIds.has(exp.categoryId)).toBe(true);
    }
  });

  it('derives non-negative product stock from stock_movements', () => {
    const stockMap = new Map<string, number>();
    for (const mv of dataset.stockMovements) {
      stockMap.set(mv.productId, (stockMap.get(mv.productId) ?? 0) + mv.quantityDelta);
    }

    for (const product of dataset.products) {
      const derivedStock = stockMap.get(product.id) ?? 0;
      expect(derivedStock).toBeGreaterThanOrEqual(0);
    }
  });

  it('populates all 7 trailing days with sales and expenses even shortly after midnight', () => {
    const earlyMorningRef = new Date(2026, 11, 31, 2, 7, 0);
    const earlyDataset = buildShopSeedDataset(earlyMorningRef);

    const salesDays = new Set(
      earlyDataset.sales
        .filter((s) => s.shopId === SEED_SHOPS[0]!.id)
        .map((s) => formatIsoDateKey(s.soldAt))
    );
    const expenseDays = new Set(
      earlyDataset.expenses
        .filter((e) => e.shopId === SEED_SHOPS[0]!.id)
        .map((e) => formatIsoDateKey(e.spentAt))
    );

    for (let offset = 0; offset < 7; offset += 1) {
      const dayKey = formatIsoDateKey(subDays(earlyMorningRef, offset));
      expect(salesDays.has(dayKey)).toBe(true);
      expect(expenseDays.has(dayKey)).toBe(true);
    }
  });
});
