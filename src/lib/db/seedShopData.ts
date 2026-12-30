import { startOfDay, subDays } from 'date-fns';

import { SEED_SHOPS, SEED_USERS } from '@/data/authSeed';
import { buildShopSeedDataset } from '@/data/shopSeed';
import { getDatabase } from '@/lib/db/sqlite';
import { formatIsoDateKey } from '@/lib/utils/date';

let seedPromise: Promise<void> | null = null;

async function reanchorStaleDemoTimeline(
  db: Awaited<ReturnType<typeof getDatabase>>,
  now: Date
): Promise<void> {
  const todayStartIso = startOfDay(now).toISOString();
  const weekStartIso = startOfDay(subDays(now, 6)).toISOString();

  const seededWeekSales = await db.getAllAsync<{ sold_at: string }>(
    `SELECT sold_at
     FROM sales
     WHERE id LIKE '85000000-0000-4000-8000-%' AND deleted_at IS NULL
       AND sold_at >= ?`,
    [weekStartIso]
  );

  const distinctLocalDays = new Set<string>();
  let latestSaleIso = '';
  for (const row of seededWeekSales) {
    if (row.sold_at > latestSaleIso) {
      latestSaleIso = row.sold_at;
    }
    const dayKey = formatIsoDateKey(row.sold_at);
    if (dayKey) {
      distinctLocalDays.add(dayKey);
    }
  }

  const needsReanchor =
    seededWeekSales.length === 0 ||
    latestSaleIso < todayStartIso ||
    distinctLocalDays.size < 7;

  if (!needsReanchor) {
    return;
  }

  const fresh = buildShopSeedDataset(now);
  await db.withTransactionAsync(async () => {
    for (const pur of fresh.purchases) {
      await db.runAsync(
        `UPDATE purchases SET purchased_at = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [pur.purchasedAt, pur.purchasedAt, pur.purchasedAt, pur.id]
      );
    }
    for (const sale of fresh.sales) {
      await db.runAsync(
        `UPDATE sales SET sold_at = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [sale.soldAt, sale.soldAt, sale.soldAt, sale.id]
      );
    }
    for (const exp of fresh.expenses) {
      await db.runAsync(
        `UPDATE expenses SET spent_at = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [exp.spentAt, exp.spentAt, exp.spentAt, exp.id]
      );
    }
    for (const pay of fresh.payments) {
      await db.runAsync(
        `UPDATE payments SET paid_at = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [pay.paidAt, pay.paidAt, pay.paidAt, pay.id]
      );
    }
    for (const led of fresh.ledgerEntries) {
      await db.runAsync(
        `UPDATE ledger_entries SET entry_date = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [led.entryDate, led.entryDate, led.entryDate, led.id]
      );
    }
    for (const cb of fresh.cashbookEntries) {
      await db.runAsync(
        `UPDATE cashbook_entries SET entry_at = ?, created_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [cb.entryAt, cb.entryAt, cb.entryAt, cb.id]
      );
    }
    for (const mv of fresh.stockMovements) {
      await db.runAsync(
        `UPDATE stock_movements SET created_at = ? WHERE id = ? AND deleted_at IS NULL`,
        [mv.createdAt, mv.id]
      );
    }
  });
}

export async function ensureShopDataSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const db = await getDatabase();
      const now = new Date();
      const existingProducts = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM products'
      );
      if ((existingProducts?.count ?? 0) > 0) {
        await reanchorStaleDemoTimeline(db, now);
        return;
      }

      const data = buildShopSeedDataset(now);
      const ts = data.timestamp;

      await db.withTransactionAsync(async () => {
        for (const shop of SEED_SHOPS) {
          await db.runAsync(
            `INSERT OR IGNORE INTO shops
              (id, name, business_type, phone, address, currency_code, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, 'BDT', ?, ?, NULL)`,
            [
              shop.id,
              shop.name,
              shop.businessType,
              shop.phone,
              shop.address,
              shop.createdAt,
              shop.updatedAt,
            ]
          );
        }

        for (const user of SEED_USERS) {
          await db.runAsync(
            `INSERT OR IGNORE INTO users
              (id, shop_id, full_name, phone, role, password_hash, pin_hash, is_active, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, NULL)`,
            [
              user.id,
              user.shopId,
              user.fullName,
              user.phone,
              user.role,
              user.demoPassword,
              user.demoPin,
              user.createdAt,
              user.updatedAt,
            ]
          );
        }

        for (const cat of data.categories) {
          await db.runAsync(
            `INSERT OR IGNORE INTO categories
              (id, shop_id, name, parent_id, sort_order, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
            [cat.id, cat.shopId, cat.name, cat.parentId, cat.sortOrder, ts, ts]
          );
        }

        for (const brand of data.brands) {
          await db.runAsync(
            `INSERT OR IGNORE INTO brands
              (id, shop_id, name, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, NULL)`,
            [brand.id, brand.shopId, brand.name, ts, ts]
          );
        }

        for (const product of data.products) {
          await db.runAsync(
            `INSERT OR IGNORE INTO products
              (id, shop_id, category_id, brand_id, name, sku, barcode, base_unit, pack_unit, pack_conversion_factor,
               purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, min_stock, track_expiry, status, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, NULL)`,
            [
              product.id,
              product.shopId,
              product.categoryId,
              product.brandId,
              product.name,
              product.sku,
              product.barcode,
              product.baseUnit,
              product.packUnit,
              product.packConversionFactor,
              product.purchasePricePaisa,
              product.sellingPricePaisa,
              product.wholesalePricePaisa,
              product.minStock,
              product.trackExpiry ? 1 : 0,
              ts,
              ts,
            ]
          );
        }

        for (const variant of data.variants) {
          await db.runAsync(
            `INSERT OR IGNORE INTO product_variants
              (id, product_id, name, sku, barcode, size, color, weight, packaging, purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              variant.id,
              variant.productId,
              variant.name,
              variant.sku,
              variant.barcode,
              variant.size,
              variant.color,
              variant.weight,
              variant.packaging,
              variant.purchasePricePaisa,
              variant.sellingPricePaisa,
              variant.wholesalePricePaisa,
              ts,
              ts,
            ]
          );
        }

        for (const customer of data.customers) {
          await db.runAsync(
            `INSERT OR IGNORE INTO customers
              (id, shop_id, name, phone, address, notes, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              customer.id,
              customer.shopId,
              customer.name,
              customer.phone,
              customer.address,
              customer.notes,
              ts,
              ts,
            ]
          );
        }

        for (const supplier of data.suppliers) {
          await db.runAsync(
            `INSERT OR IGNORE INTO suppliers
              (id, shop_id, name, company_name, phone, address, notes, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              supplier.id,
              supplier.shopId,
              supplier.name,
              supplier.companyName,
              supplier.phone,
              supplier.address,
              supplier.notes,
              ts,
              ts,
            ]
          );
        }

        for (const purchase of data.purchases) {
          await db.runAsync(
            `INSERT OR IGNORE INTO purchases
              (id, shop_id, invoice_no, supplier_id, subtotal_paisa, discount_paisa, tax_paisa, grand_total_paisa, paid_paisa, payment_status, status, note, purchased_by, purchased_at, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              purchase.id,
              purchase.shopId,
              purchase.invoiceNo,
              purchase.supplierId,
              purchase.subtotalPaisa,
              purchase.discountPaisa,
              purchase.taxPaisa,
              purchase.grandTotalPaisa,
              purchase.paidPaisa,
              purchase.paymentStatus,
              purchase.status,
              purchase.note,
              purchase.purchasedBy,
              purchase.purchasedAt,
              purchase.purchasedAt,
              purchase.purchasedAt,
            ]
          );
        }

        for (const pItem of data.purchaseItems) {
          await db.runAsync(
            `INSERT OR IGNORE INTO purchase_items
              (id, purchase_id, product_id, variant_id, product_name, unit_name, base_quantity, display_quantity, conversion_factor, unit_cost_paisa, discount_paisa, net_total_paisa, batch_number, expiry_date, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              pItem.id,
              pItem.purchaseId,
              pItem.productId,
              pItem.variantId,
              pItem.productName,
              pItem.unitName,
              pItem.baseQuantity,
              pItem.displayQuantity,
              pItem.conversionFactor,
              pItem.unitCostPaisa,
              pItem.discountPaisa,
              pItem.netTotalPaisa,
              pItem.batchNumber,
              pItem.expiryDate,
              ts,
              ts,
            ]
          );
        }

        for (const sale of data.sales) {
          await db.runAsync(
            `INSERT OR IGNORE INTO sales
              (id, shop_id, invoice_no, customer_id, subtotal_paisa, discount_paisa, tax_paisa, round_off_paisa, grand_total_paisa, paid_paisa, payment_status, status, note, sold_by, sold_at, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              sale.id,
              sale.shopId,
              sale.invoiceNo,
              sale.customerId,
              sale.subtotalPaisa,
              sale.discountPaisa,
              sale.taxPaisa,
              sale.roundOffPaisa,
              sale.grandTotalPaisa,
              sale.paidPaisa,
              sale.paymentStatus,
              sale.status,
              sale.note,
              sale.soldBy,
              sale.soldAt,
              sale.soldAt,
              sale.soldAt,
            ]
          );
        }

        for (const sItem of data.saleItems) {
          await db.runAsync(
            `INSERT OR IGNORE INTO sale_items
              (id, sale_id, product_id, variant_id, product_name, unit_name, base_quantity, display_quantity, conversion_factor, unit_price_paisa, cost_price_paisa, discount_paisa, net_total_paisa, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              sItem.id,
              sItem.saleId,
              sItem.productId,
              sItem.variantId,
              sItem.productName,
              sItem.unitName,
              sItem.baseQuantity,
              sItem.displayQuantity,
              sItem.conversionFactor,
              sItem.unitPricePaisa,
              sItem.costPricePaisa,
              sItem.discountPaisa,
              sItem.netTotalPaisa,
              ts,
              ts,
            ]
          );
        }

        for (const mv of data.stockMovements) {
          await db.runAsync(
            `INSERT OR IGNORE INTO stock_movements
              (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa, batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              mv.id,
              mv.shopId,
              mv.productId,
              mv.variantId,
              mv.movementType,
              mv.quantityDelta,
              mv.unitCostPaisa,
              mv.batchNumber,
              mv.expiryDate,
              mv.referenceType,
              mv.referenceId,
              mv.note,
              mv.createdBy,
              mv.createdAt,
              mv.createdAt,
            ]
          );
        }

        for (const pay of data.payments) {
          await db.runAsync(
            `INSERT OR IGNORE INTO payments
              (id, shop_id, party_type, party_id, reference_type, reference_id, direction, method, amount_paisa, note, paid_at, recorded_by, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              pay.id,
              pay.shopId,
              pay.partyType,
              pay.partyId,
              pay.referenceType,
              pay.referenceId,
              pay.direction,
              pay.method,
              pay.amountPaisa,
              pay.note,
              pay.paidAt,
              pay.recordedBy,
              pay.paidAt,
              pay.paidAt,
            ]
          );
        }

        for (const led of data.ledgerEntries) {
          await db.runAsync(
            `INSERT OR IGNORE INTO ledger_entries
              (id, shop_id, party_type, party_id, entry_type, debit_paisa, credit_paisa, reference_type, reference_id, note, entry_date, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              led.id,
              led.shopId,
              led.partyType,
              led.partyId,
              led.entryType,
              led.debitPaisa,
              led.creditPaisa,
              led.referenceType,
              led.referenceId,
              led.note,
              led.entryDate,
              led.entryDate,
              led.entryDate,
            ]
          );
        }

        for (const expCat of data.expenseCategories) {
          await db.runAsync(
            `INSERT OR IGNORE INTO expense_categories
              (id, shop_id, name, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, NULL)`,
            [expCat.id, expCat.shopId, expCat.name, ts, ts]
          );
        }

        for (const exp of data.expenses) {
          await db.runAsync(
            `INSERT OR IGNORE INTO expenses
              (id, shop_id, category_id, title, amount_paisa, payment_method, note, spent_at, recorded_by, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              exp.id,
              exp.shopId,
              exp.categoryId,
              exp.title,
              exp.amountPaisa,
              exp.paymentMethod,
              exp.note,
              exp.spentAt,
              exp.recordedBy,
              exp.spentAt,
              exp.spentAt,
            ]
          );
        }

        for (const cb of data.cashbookEntries) {
          await db.runAsync(
            `INSERT OR IGNORE INTO cashbook_entries
              (id, shop_id, entry_type, payment_method, amount_paisa, category_label, reference_type, reference_id, note, entry_at, recorded_by, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              cb.id,
              cb.shopId,
              cb.entryType,
              cb.paymentMethod,
              cb.amountPaisa,
              cb.categoryLabel,
              cb.referenceType,
              cb.referenceId,
              cb.note,
              cb.entryAt,
              cb.recordedBy,
              cb.entryAt,
              cb.entryAt,
            ]
          );
        }

        for (const setting of data.shopSettings) {
          await db.runAsync(
            `INSERT OR IGNORE INTO shop_settings
              (id, shop_id, allow_negative_stock, default_tax_percent, round_to_taka, receipt_width_mm, voice_assistant_enabled, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
            [
              setting.id,
              setting.shopId,
              setting.allowNegativeStock ? 1 : 0,
              setting.defaultTaxPercent,
              setting.roundToTaka ? 1 : 0,
              setting.receiptWidthMm,
              setting.voiceAssistantEnabled ? 1 : 0,
              ts,
              ts,
            ]
          );
        }
      });
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

const TABLES_RESET_ORDER = [
  'sale_items',
  'purchase_items',
  'payments',
  'ledger_entries',
  'cashbook_entries',
  'stock_movements',
  'expenses',
  'expense_categories',
  'sales',
  'purchases',
  'product_variants',
  'products',
  'customers',
  'suppliers',
  'categories',
  'brands',
  'shop_settings',
  'users',
  'shops',
] as const;

export async function resetShopDemoData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const table of TABLES_RESET_ORDER) {
      await db.runAsync(`DELETE FROM ${table}`);
    }
  });
  seedPromise = null;
  await ensureShopDataSeeded();
}
