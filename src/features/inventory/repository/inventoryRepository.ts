import { addDays } from 'date-fns';

import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { biText } from '@/lib/i18n';
import type { StockMovementType } from '@/lib/types/common.types';
import {
  calculateStockValuePaisa,
  canFulfillStock,
  convertToBaseUnitQuantity,
} from '@/lib/utils/calculations/inventory.calculation';
import { formatIsoDateKey } from '@/lib/utils/date';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  InventoryFilterStatus,
  InventoryItemSummary,
  InventoryMovementRecord,
  InventoryOverviewData,
  ShopOption,
  StockAdjustmentInput,
  StockTransferInput,
} from '../types/inventory.types';

interface InventorySqlRow {
  id: string;
  shop_id: string;
  category_name: string | null;
  brand_name: string | null;
  name: string;
  sku: string;
  barcode: string | null;
  base_unit: string;
  pack_unit: string | null;
  pack_conversion_factor: number;
  purchase_price_paisa: number;
  selling_price_paisa: number;
  min_stock: number;
  track_expiry: number;
  current_stock: number | null;
  nearest_expiry_date: string | null;
  nearest_batch_number: string | null;
}

interface MovementSqlRow {
  id: string;
  product_id: string;
  product_name: string;
  base_unit: string;
  movement_type: string;
  quantity_delta: number;
  unit_cost_paisa: number;
  batch_number: string | null;
  expiry_date: string | null;
  reference_type: string | null;
  reference_id: string | null;
  note: string | null;
  created_at: string;
}

export async function isNegativeStockAllowed(shopId: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ allow_negative_stock: number }>(
    `SELECT allow_negative_stock FROM shop_settings
     WHERE shop_id = ? AND deleted_at IS NULL`,
    [shopId]
  );
  return row?.allow_negative_stock === 1;
}

export const inventoryRepository = {
  async getInventoryOverview(
    shopId: string,
    params?: { search?: string; filter?: InventoryFilterStatus }
  ): Promise<InventoryOverviewData> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const rows = await db.getAllAsync<InventorySqlRow>(
      `SELECT p.id, p.shop_id, c.name AS category_name, b.name AS brand_name,
              p.name, p.sku, p.barcode, p.base_unit, p.pack_unit,
              p.pack_conversion_factor, p.purchase_price_paisa,
              p.selling_price_paisa, p.min_stock, p.track_expiry,
              COALESCE((
                SELECT SUM(sm.quantity_delta)
                FROM stock_movements sm
                WHERE sm.product_id = p.id AND sm.deleted_at IS NULL
              ), 0) AS current_stock,
              (
                SELECT sm2.expiry_date
                FROM stock_movements sm2
                WHERE sm2.product_id = p.id
                  AND sm2.deleted_at IS NULL
                  AND sm2.expiry_date IS NOT NULL
                  AND sm2.quantity_delta > 0
                ORDER BY sm2.expiry_date ASC
                LIMIT 1
              ) AS nearest_expiry_date,
              (
                SELECT sm3.batch_number
                FROM stock_movements sm3
                WHERE sm3.product_id = p.id
                  AND sm3.deleted_at IS NULL
                  AND sm3.batch_number IS NOT NULL
                ORDER BY sm3.created_at DESC
                LIMIT 1
              ) AS nearest_batch_number
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.shop_id = ? AND p.deleted_at IS NULL AND p.status = 'active'
       ORDER BY current_stock ASC, p.name ASC`,
      [shopId]
    );

    const soonCutoffKey = formatIsoDateKey(addDays(new Date(), 45));

    const allMapped: InventoryItemSummary[] = rows.map((r) => {
      const currentStock = Number(r.current_stock ?? 0);
      return {
        id: r.id,
        shopId: r.shop_id,
        categoryName: r.category_name ?? 'অন্যান্য',
        brandName: r.brand_name,
        name: r.name,
        sku: r.sku,
        barcode: r.barcode,
        baseUnit: r.base_unit,
        packUnit: r.pack_unit,
        packConversionFactor: Number(r.pack_conversion_factor ?? 1),
        purchasePricePaisa: Math.round(r.purchase_price_paisa),
        sellingPricePaisa: Math.round(r.selling_price_paisa),
        minStock: Number(r.min_stock ?? 0),
        trackExpiry: r.track_expiry === 1,
        currentStock,
        stockValueCostPaisa: calculateStockValuePaisa(
          currentStock,
          Math.round(r.purchase_price_paisa)
        ),
        stockValueSellingPaisa: calculateStockValuePaisa(
          currentStock,
          Math.round(r.selling_price_paisa)
        ),
        nearestExpiryDate: r.nearest_expiry_date,
        nearestBatchNumber: r.nearest_batch_number,
      };
    });

    const totalCostValuePaisa = allMapped.reduce(
      (sum, item) => sum + item.stockValueCostPaisa,
      0
    );
    const totalSellingValuePaisa = allMapped.reduce(
      (sum, item) => sum + item.stockValueSellingPaisa,
      0
    );
    const valuation = {
      totalProducts: allMapped.length,
      totalUnits: allMapped.reduce(
        (sum, item) => sum + Math.max(0, item.currentStock),
        0
      ),
      lowStockCount: allMapped.filter(
        (item) => item.currentStock > 0 && item.currentStock <= item.minStock
      ).length,
      outOfStockCount: allMapped.filter((item) => item.currentStock <= 0).length,
      expiringSoonCount: allMapped.filter(
        (item) =>
          item.trackExpiry &&
          item.nearestExpiryDate !== null &&
          item.nearestExpiryDate.slice(0, 10) <= soonCutoffKey
      ).length,
      totalCostValuePaisa,
      totalSellingValuePaisa,
      potentialProfitPaisa: Math.max(
        0,
        totalSellingValuePaisa - totalCostValuePaisa
      ),
    };

    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();
    const filter = params?.filter ?? 'all';

    const filtered = allMapped.filter((item) => {
      if (filter === 'in_stock' && item.currentStock <= item.minStock) {
        return false;
      }
      if (
        filter === 'low' &&
        !(item.currentStock > 0 && item.currentStock <= item.minStock)
      ) {
        return false;
      }
      if (filter === 'out' && item.currentStock > 0) {
        return false;
      }
      if (
        filter === 'expiring' &&
        !(
          item.trackExpiry &&
          item.nearestExpiryDate !== null &&
          item.nearestExpiryDate.slice(0, 10) <= soonCutoffKey
        )
      ) {
        return false;
      }

      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        (item.barcode?.toLowerCase().includes(query) ?? false) ||
        item.categoryName.toLowerCase().includes(query)
      );
    });

    return { items: filtered, valuation };
  },

  async getMovementHistory(
    shopId: string,
    params?: { productId?: string; movementFilter?: string; search?: string }
  ): Promise<readonly InventoryMovementRecord[]> {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const conditions = ['sm.shop_id = ?', 'sm.deleted_at IS NULL'];
    const args: (string | number)[] = [shopId];

    if (params?.productId) {
      conditions.push('sm.product_id = ?');
      args.push(params.productId);
    }

    if (params?.movementFilter && params.movementFilter !== 'all') {
      if (params.movementFilter === 'ADJUSTMENT') {
        conditions.push(
          "(sm.movement_type = 'ADJUSTMENT_IN' OR sm.movement_type = 'ADJUSTMENT_OUT')"
        );
      } else if (params.movementFilter === 'TRANSFER') {
        conditions.push(
          "(sm.movement_type = 'TRANSFER_IN' OR sm.movement_type = 'TRANSFER_OUT')"
        );
      } else if (params.movementFilter === 'RETURN') {
        conditions.push(
          "(sm.movement_type = 'RETURN_IN' OR sm.movement_type = 'RETURN_OUT')"
        );
      } else {
        conditions.push('sm.movement_type = ?');
        args.push(params.movementFilter);
      }
    }

    if (params?.search?.trim()) {
      const normalized = `%${normalizeDigitsToEnglish(params.search.trim())}%`;
      conditions.push(
        '(p.name LIKE ? OR p.sku LIKE ? OR sm.note LIKE ? OR sm.batch_number LIKE ?)'
      );
      args.push(normalized, normalized, normalized, normalized);
    }

    const rows = await db.getAllAsync<MovementSqlRow>(
      `SELECT sm.id, sm.product_id, p.name AS product_name, p.base_unit,
              sm.movement_type, sm.quantity_delta, sm.unit_cost_paisa,
              sm.batch_number, sm.expiry_date, sm.reference_type, sm.reference_id,
              sm.note, sm.created_at
       FROM stock_movements sm
       JOIN products p ON p.id = sm.product_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY sm.created_at DESC
       LIMIT 120`,
      args
    );

    return rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      baseUnit: row.base_unit,
      movementType: row.movement_type as StockMovementType,
      quantityDelta: Number(row.quantity_delta),
      unitCostPaisa: Math.round(row.unit_cost_paisa),
      batchNumber: row.batch_number,
      expiryDate: row.expiry_date,
      referenceType: row.reference_type,
      referenceId: row.reference_id,
      note: row.note,
      createdAt: row.created_at,
    }));
  },

  async getOtherShops(currentShopId: string): Promise<readonly ShopOption[]> {
    const db = await getDatabase();
    return db.getAllAsync<ShopOption>(
      `SELECT id, name, address FROM shops
       WHERE id != ? AND deleted_at IS NULL
       ORDER BY name ASC`,
      [currentShopId]
    );
  },

  async adjustStock(
    shopId: string,
    userId: string,
    input: StockAdjustmentInput
  ): Promise<void> {
    const db = await getDatabase();
    const product = await db.getFirstAsync<{
      id: string;
      pack_conversion_factor: number;
      purchase_price_paisa: number;
    }>(
      `SELECT id, pack_conversion_factor, purchase_price_paisa
       FROM products
       WHERE id = ? AND shop_id = ? AND deleted_at IS NULL`,
      [input.productId, shopId]
    );

    if (!product) {
      throw new Error(biText('পণ্যটি খুঁজে পাওয়া যায়নি', 'Product not found'));
    }

    const conversionFactor =
      input.unitMode === 'pack'
        ? Math.max(1, Number(product.pack_conversion_factor ?? 1))
        : 1;
    const baseQty = convertToBaseUnitQuantity(input.quantity, conversionFactor);

    if (baseQty <= 0) {
      throw new Error(
        biText(
          'সমন্বয়ের পরিমাণ ০-এর বেশি হতে হবে',
          'Adjustment quantity must be greater than 0'
        )
      );
    }

    if (input.direction === 'out') {
      const stockRow = await db.getFirstAsync<{ total_stock: number | null }>(
        `SELECT SUM(quantity_delta) AS total_stock FROM stock_movements
         WHERE product_id = ? AND deleted_at IS NULL`,
        [input.productId]
      );
      const currentStock = Number(stockRow?.total_stock ?? 0);
      const allowNeg = await isNegativeStockAllowed(shopId);
      const check = canFulfillStock({
        currentQty: currentStock,
        requestedBaseQty: baseQty,
        allowNegativeStock: allowNeg,
      });
      if (!check.allowed) {
        throw new Error(
          biText(
            'পর্যাপ্ত স্টক নেই (নেগেটিভ স্টক বন্ধ আছে)',
            'Insufficient stock (negative stock is disabled)'
          )
        );
      }
    }

    const ts = nowIso();
    const movementType: StockMovementType =
      input.direction === 'in' ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT';
    const delta = input.direction === 'in' ? baseQty : -baseQty;
    const unitCost =
      input.unitCostPaisa > 0
        ? input.unitCostPaisa
        : Math.round(product.purchase_price_paisa);

    await db.runAsync(
      `INSERT INTO stock_movements
        (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
         batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, 'adjustment', NULL, ?, ?, ?, ?, NULL)`,
      [
        createUuid(),
        shopId,
        input.productId,
        movementType,
        delta,
        unitCost,
        input.batchNumber?.trim() || null,
        input.expiryDate?.trim() || null,
        input.note.trim(),
        userId,
        ts,
        ts,
      ]
    );
  },

  async transferStock(
    shopId: string,
    userId: string,
    input: StockTransferInput
  ): Promise<void> {
    const db = await getDatabase();
    const product = await db.getFirstAsync<{
      id: string;
      category_id: string;
      brand_id: string | null;
      name: string;
      sku: string;
      barcode: string | null;
      base_unit: string;
      pack_unit: string | null;
      pack_conversion_factor: number;
      purchase_price_paisa: number;
      selling_price_paisa: number;
      wholesale_price_paisa: number;
      min_stock: number;
      track_expiry: number;
    }>(
      `SELECT id, category_id, brand_id, name, sku, barcode, base_unit, pack_unit,
              pack_conversion_factor, purchase_price_paisa, selling_price_paisa,
              wholesale_price_paisa, min_stock, track_expiry
       FROM products
       WHERE id = ? AND shop_id = ? AND deleted_at IS NULL`,
      [input.productId, shopId]
    );

    if (!product) {
      throw new Error(biText('পণ্যটি খুঁজে পাওয়া যায়নি', 'Product not found'));
    }

    const conversionFactor =
      input.unitMode === 'pack'
        ? Math.max(1, Number(product.pack_conversion_factor ?? 1))
        : 1;
    const baseQty = convertToBaseUnitQuantity(input.quantity, conversionFactor);

    if (baseQty <= 0) {
      throw new Error(
        biText(
          'ট্রান্সফারের পরিমাণ ০-এর বেশি হতে হবে',
          'Transfer quantity must be greater than 0'
        )
      );
    }

    const stockRow = await db.getFirstAsync<{ total_stock: number | null }>(
      `SELECT SUM(quantity_delta) AS total_stock FROM stock_movements
       WHERE product_id = ? AND deleted_at IS NULL`,
      [input.productId]
    );
    const currentStock = Number(stockRow?.total_stock ?? 0);
    const allowNeg = await isNegativeStockAllowed(shopId);
    const check = canFulfillStock({
      currentQty: currentStock,
      requestedBaseQty: baseQty,
      allowNegativeStock: allowNeg,
    });

    if (!check.allowed) {
      throw new Error(
        biText(
          'ট্রান্সফারের জন্য পর্যাপ্ত স্টক নেই',
          'Insufficient stock for transfer'
        )
      );
    }

    const ts = nowIso();
    const transferRefId = createUuid();
    const finalNote = `${input.targetLocationLabel}${input.note.trim() ? ` · ${input.note.trim()}` : ''}`;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO stock_movements
          (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
           batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, NULL, 'TRANSFER_OUT', ?, ?, NULL, NULL, 'transfer', ?, ?, ?, ?, ?, NULL)`,
        [
          createUuid(),
          shopId,
          product.id,
          -baseQty,
          product.purchase_price_paisa,
          transferRefId,
          `ট্রান্সফার -> ${finalNote}`,
          userId,
          ts,
          ts,
        ]
      );

      if (input.targetType === 'branch_shop' && input.targetShopId) {
        let targetProduct = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM products
           WHERE shop_id = ? AND sku = ? AND deleted_at IS NULL`,
          [input.targetShopId, product.sku]
        );

        if (!targetProduct) {
          let targetCat = await db.getFirstAsync<{ id: string }>(
            `SELECT id FROM categories
             WHERE shop_id = ? AND deleted_at IS NULL
             ORDER BY sort_order ASC LIMIT 1`,
            [input.targetShopId]
          );

          if (!targetCat) {
            const catId = createUuid();
            await db.runAsync(
              `INSERT INTO categories
                (id, shop_id, name, parent_id, sort_order, created_at, updated_at, deleted_at)
               VALUES (?, ?, 'সাধারণ পণ্য', NULL, 1, ?, ?, NULL)`,
              [catId, input.targetShopId, ts, ts]
            );
            targetCat = { id: catId };
          }

          const newTargetProdId = createUuid();
          await db.runAsync(
            `INSERT INTO products
              (id, shop_id, category_id, brand_id, name, sku, barcode, base_unit, pack_unit, pack_conversion_factor,
               purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, min_stock, track_expiry, status, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, NULL)`,
            [
              newTargetProdId,
              input.targetShopId,
              targetCat.id,
              product.name,
              product.sku,
              product.barcode,
              product.base_unit,
              product.pack_unit,
              product.pack_conversion_factor,
              product.purchase_price_paisa,
              product.selling_price_paisa,
              product.wholesale_price_paisa,
              product.min_stock,
              product.track_expiry,
              ts,
              ts,
            ]
          );
          targetProduct = { id: newTargetProdId };
        }

        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa,
             batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 'TRANSFER_IN', ?, ?, NULL, NULL, 'transfer', ?, ?, ?, ?, ?, NULL)`,
          [
            createUuid(),
            input.targetShopId,
            targetProduct.id,
            baseQty,
            product.purchase_price_paisa,
            transferRefId,
            `প্রাপ্ত ট্রান্সফার · ${finalNote}`,
            userId,
            ts,
            ts,
          ]
        );
      }
    });
  },
};
