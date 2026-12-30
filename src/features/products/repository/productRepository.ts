import { Decimal } from 'decimal.js';

import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type {
  BulkPriceUpdateInput,
  CreateProductInput,
  CreateVariantInput,
  CsvProductImportRow,
  PaginatedProductsResult,
  ProductDetail,
  ProductFilterParams,
  ProductListItem,
  ProductSortOption,
  ProductStatus,
  ProductStockMovementItem,
  ProductVariantItem,
} from '../types/product.types';

interface ProductRow {
  id: string;
  shop_id: string;
  category_id: string;
  category_name: string | null;
  brand_id: string | null;
  brand_name: string | null;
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
  status: string;
  current_stock: number | null;
  variant_count: number | null;
  created_at: string;
  updated_at: string;
}

function mapProductRow(row: ProductRow): ProductListItem {
  return {
    id: row.id,
    shopId: row.shop_id,
    categoryId: row.category_id,
    categoryName: row.category_name ?? 'অন্যান্য',
    brandId: row.brand_id,
    brandName: row.brand_name,
    name: row.name,
    sku: row.sku,
    barcode: row.barcode,
    baseUnit: row.base_unit,
    packUnit: row.pack_unit,
    packConversionFactor: Number(row.pack_conversion_factor ?? 1),
    purchasePricePaisa: Math.round(row.purchase_price_paisa),
    sellingPricePaisa: Math.round(row.selling_price_paisa),
    wholesalePricePaisa: Math.round(row.wholesale_price_paisa),
    minStock: Number(row.min_stock ?? 0),
    trackExpiry: row.track_expiry === 1,
    status: (row.status as ProductStatus) || 'active',
    currentStock: Number(row.current_stock ?? 0),
    variantCount: Number(row.variant_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getOrderBySql(sort: ProductSortOption = 'name_asc'): string {
  switch (sort) {
    case 'price_asc':
      return 'p.selling_price_paisa ASC, p.name ASC';
    case 'price_desc':
      return 'p.selling_price_paisa DESC, p.name ASC';
    case 'stock_asc':
      return 'current_stock ASC, p.name ASC';
    case 'newest':
      return 'p.created_at DESC, p.name ASC';
    case 'name_asc':
    default:
      return 'p.name ASC';
  }
}

export interface ProductRepository {
  getProductsPage(
    shopId: string,
    params: ProductFilterParams
  ): Promise<PaginatedProductsResult>;
  getProductById(productId: string): Promise<ProductDetail | null>;
  createProduct(
    shopId: string,
    userId: string,
    input: CreateProductInput
  ): Promise<string>;
  updateProduct(productId: string, input: CreateProductInput): Promise<void>;
  archiveProduct(productId: string, archived: boolean): Promise<void>;
  addVariant(productId: string, input: CreateVariantInput): Promise<void>;
  deleteVariant(variantId: string): Promise<void>;
  bulkUpdatePrices(input: BulkPriceUpdateInput): Promise<number>;
  bulkArchive(productIds: readonly string[]): Promise<number>;
  exportProductsCsv(shopId: string): Promise<string>;
  importProductsCsv(
    shopId: string,
    userId: string,
    rows: readonly CsvProductImportRow[]
  ): Promise<number>;
}

export const productRepository: ProductRepository = {
  async getProductsPage(shopId, params) {
    await ensureShopDataSeeded();
    const db = await getDatabase();

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, params.pageSize ?? 20);
    const offset = (page - 1) * pageSize;
    const stockFilter = params.stockFilter ?? 'all';

    const whereClauses: string[] = ['p.shop_id = ?', 'p.deleted_at IS NULL'];
    const queryParams: (string | number)[] = [shopId];

    if (stockFilter === 'archived') {
      whereClauses.push("p.status = 'archived'");
    } else {
      whereClauses.push("p.status = 'active'");
    }

    if (params.categoryId) {
      whereClauses.push('p.category_id = ?');
      queryParams.push(params.categoryId);
    }

    if (params.brandId) {
      whereClauses.push('p.brand_id = ?');
      queryParams.push(params.brandId);
    }

    const rawSearch = (params.search ?? '').trim();
    if (rawSearch.length > 0) {
      const normalized = normalizeDigitsToEnglish(rawSearch).toLowerCase();
      const pattern = `%${normalized}%`;
      const rawPattern = `%${rawSearch.toLowerCase()}%`;
      whereClauses.push(
        '(LOWER(p.name) LIKE ? OR LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(COALESCE(p.barcode, \'\')) LIKE ?)'
      );
      queryParams.push(rawPattern, pattern, pattern, pattern);
    }

    const havingClause =
      stockFilter === 'in_stock'
        ? 'HAVING current_stock > p.min_stock'
        : stockFilter === 'low'
          ? 'HAVING current_stock > 0 AND current_stock <= p.min_stock'
          : stockFilter === 'out'
            ? 'HAVING current_stock <= 0'
            : '';

    const whereSql = whereClauses.join(' AND ');
    const orderBySql = getOrderBySql(params.sort);

    const baseQuery = `
      SELECT
        p.id,
        p.shop_id,
        p.category_id,
        c.name as category_name,
        p.brand_id,
        b.name as brand_name,
        p.name,
        p.sku,
        p.barcode,
        p.base_unit,
        p.pack_unit,
        p.pack_conversion_factor,
        p.purchase_price_paisa,
        p.selling_price_paisa,
        p.wholesale_price_paisa,
        p.min_stock,
        p.track_expiry,
        p.status,
        COALESCE((SELECT SUM(sm.quantity_delta) FROM stock_movements sm WHERE sm.product_id = p.id AND sm.deleted_at IS NULL), 0) as current_stock,
        (SELECT COUNT(*) FROM product_variants pv WHERE pv.product_id = p.id AND pv.deleted_at IS NULL) as variant_count,
        p.created_at,
        p.updated_at
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN brands b ON b.id = p.brand_id
      WHERE ${whereSql}
      ${havingClause}
    `;

    const countRow = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) as total FROM (${baseQuery}) sub`,
      queryParams
    );
    const totalCount = Number(countRow?.total ?? 0);

    const rows = await db.getAllAsync<ProductRow>(
      `${baseQuery} ORDER BY ${orderBySql} LIMIT ? OFFSET ?`,
      [...queryParams, pageSize, offset]
    );

    const items = rows.map(mapProductRow);
    return {
      items,
      totalCount,
      page,
      pageSize,
      hasMore: offset + items.length < totalCount,
    };
  },

  async getProductById(productId) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const row = await db.getFirstAsync<ProductRow>(
      `SELECT
        p.id,
        p.shop_id,
        p.category_id,
        c.name as category_name,
        p.brand_id,
        b.name as brand_name,
        p.name,
        p.sku,
        p.barcode,
        p.base_unit,
        p.pack_unit,
        p.pack_conversion_factor,
        p.purchase_price_paisa,
        p.selling_price_paisa,
        p.wholesale_price_paisa,
        p.min_stock,
        p.track_expiry,
        p.status,
        COALESCE((SELECT SUM(sm.quantity_delta) FROM stock_movements sm WHERE sm.product_id = p.id AND sm.deleted_at IS NULL), 0) as current_stock,
        (SELECT COUNT(*) FROM product_variants pv WHERE pv.product_id = p.id AND pv.deleted_at IS NULL) as variant_count,
        p.created_at,
        p.updated_at
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.id = ? AND p.deleted_at IS NULL`,
      [productId]
    );

    if (!row) return null;

    const variantRows = await db.getAllAsync<{
      id: string;
      product_id: string;
      name: string;
      sku: string;
      barcode: string | null;
      size: string | null;
      color: string | null;
      weight: string | null;
      packaging: string | null;
      purchase_price_paisa: number;
      selling_price_paisa: number;
      wholesale_price_paisa: number;
    }>(
      `SELECT * FROM product_variants WHERE product_id = ? AND deleted_at IS NULL ORDER BY created_at ASC`,
      [productId]
    );

    const movementRows = await db.getAllAsync<{
      id: string;
      movement_type: string;
      quantity_delta: number;
      unit_cost_paisa: number;
      batch_number: string | null;
      expiry_date: string | null;
      note: string | null;
      created_at: string;
    }>(
      `SELECT id, movement_type, quantity_delta, unit_cost_paisa, batch_number, expiry_date, note, created_at
       FROM stock_movements
       WHERE product_id = ? AND deleted_at IS NULL
       ORDER BY created_at DESC
       LIMIT 10`,
      [productId]
    );

    const variants: ProductVariantItem[] = variantRows.map((v) => ({
      id: v.id,
      productId: v.product_id,
      name: v.name,
      sku: v.sku,
      barcode: v.barcode,
      size: v.size,
      color: v.color,
      weight: v.weight,
      packaging: v.packaging,
      purchasePricePaisa: Math.round(v.purchase_price_paisa),
      sellingPricePaisa: Math.round(v.selling_price_paisa),
      wholesalePricePaisa: Math.round(v.wholesale_price_paisa),
    }));

    const recentMovements: ProductStockMovementItem[] = movementRows.map((m) => ({
      id: m.id,
      movementType: m.movement_type,
      quantityDelta: Number(m.quantity_delta),
      unitCostPaisa: Math.round(m.unit_cost_paisa),
      batchNumber: m.batch_number,
      expiryDate: m.expiry_date,
      note: m.note,
      createdAt: m.created_at,
    }));

    return {
      ...mapProductRow(row),
      variants,
      recentMovements,
    };
  },

  async createProduct(shopId, userId, input) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO products
          (id, shop_id, category_id, brand_id, name, sku, barcode, base_unit, pack_unit, pack_conversion_factor,
           purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, min_stock, track_expiry, status, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, NULL)`,
        [
          id,
          shopId,
          input.categoryId,
          input.brandId,
          input.name.trim(),
          input.sku.trim(),
          input.barcode ? input.barcode.trim() : null,
          input.baseUnit.trim(),
          input.packUnit ? input.packUnit.trim() : null,
          input.packConversionFactor > 0 ? input.packConversionFactor : 1,
          Math.round(input.purchasePricePaisa),
          Math.round(input.sellingPricePaisa),
          Math.round(input.wholesalePricePaisa),
          input.minStock,
          input.trackExpiry ? 1 : 0,
          ts,
          ts,
        ]
      );

      if ((input.initialStock ?? 0) > 0) {
        const mvId = createUuid();
        await db.runAsync(
          `INSERT INTO stock_movements
            (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa, batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, NULL, 'OPENING', ?, ?, ?, ?, 'opening', ?, 'প্রারম্ভিক স্টক যোগ', ?, ?, ?, NULL)`,
          [
            mvId,
            shopId,
            id,
            input.initialStock ?? 0,
            Math.round(input.purchasePricePaisa),
            input.batchNumber ? input.batchNumber.trim() : null,
            input.expiryDate ? input.expiryDate.trim() : null,
            id,
            userId,
            ts,
            ts,
          ]
        );
      }
    });

    return id;
  },

  async updateProduct(productId, input) {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE products SET
        category_id = ?,
        brand_id = ?,
        name = ?,
        sku = ?,
        barcode = ?,
        base_unit = ?,
        pack_unit = ?,
        pack_conversion_factor = ?,
        purchase_price_paisa = ?,
        selling_price_paisa = ?,
        wholesale_price_paisa = ?,
        min_stock = ?,
        track_expiry = ?,
        updated_at = ?
       WHERE id = ?`,
      [
        input.categoryId,
        input.brandId,
        input.name.trim(),
        input.sku.trim(),
        input.barcode ? input.barcode.trim() : null,
        input.baseUnit.trim(),
        input.packUnit ? input.packUnit.trim() : null,
        input.packConversionFactor > 0 ? input.packConversionFactor : 1,
        Math.round(input.purchasePricePaisa),
        Math.round(input.sellingPricePaisa),
        Math.round(input.wholesalePricePaisa),
        input.minStock,
        input.trackExpiry ? 1 : 0,
        nowIso(),
        productId,
      ]
    );
  },

  async archiveProduct(productId, archived) {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE products SET status = ?, updated_at = ? WHERE id = ?`,
      [archived ? 'archived' : 'active', nowIso(), productId]
    );
  },

  async addVariant(productId, input) {
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    await db.runAsync(
      `INSERT INTO product_variants
        (id, product_id, name, sku, barcode, size, color, weight, packaging, purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        id,
        productId,
        input.name.trim(),
        input.sku.trim(),
        input.barcode,
        input.size,
        input.color,
        input.weight,
        input.packaging,
        Math.round(input.purchasePricePaisa),
        Math.round(input.sellingPricePaisa),
        Math.round(input.wholesalePricePaisa),
        ts,
        ts,
      ]
    );
  },

  async deleteVariant(variantId) {
    const db = await getDatabase();
    const ts = nowIso();
    await db.runAsync(
      `UPDATE product_variants SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [ts, ts, variantId]
    );
  },

  async bulkUpdatePrices(input) {
    if (input.productIds.length === 0) return 0;
    const db = await getDatabase();
    const ts = nowIso();
    const placeholders = input.productIds.map(() => '?').join(', ');

    const rows = await db.getAllAsync<{
      id: string;
      purchase_price_paisa: number;
      selling_price_paisa: number;
      wholesale_price_paisa: number;
    }>(
      `SELECT id, purchase_price_paisa, selling_price_paisa, wholesale_price_paisa
       FROM products
       WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
      [...input.productIds]
    );

    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        const current = row[input.targetField];
        let nextValue = current;
        const val = new Decimal(input.value);

        if (input.mode === 'percent_increase') {
          nextValue = new Decimal(current)
            .mul(new Decimal(1).plus(val.div(100)))
            .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
            .toNumber();
        } else if (input.mode === 'percent_decrease') {
          nextValue = new Decimal(current)
            .mul(Decimal.max(0, new Decimal(1).minus(val.div(100))))
            .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
            .toNumber();
        } else if (input.mode === 'fixed_increase') {
          nextValue = current + Math.round(input.value);
        } else {
          nextValue = Math.max(0, current - Math.round(input.value));
        }

        const columnSql =
          input.targetField === 'selling_price_paisa'
            ? 'selling_price_paisa'
            : input.targetField === 'wholesale_price_paisa'
              ? 'wholesale_price_paisa'
              : 'purchase_price_paisa';

        await db.runAsync(
          `UPDATE products SET ${columnSql} = ?, updated_at = ? WHERE id = ?`,
          [Math.max(0, nextValue), ts, row.id]
        );
      }
    });

    return rows.length;
  },

  async bulkArchive(productIds) {
    if (productIds.length === 0) return 0;
    const db = await getDatabase();
    const placeholders = productIds.map(() => '?').join(', ');
    const res = await db.runAsync(
      `UPDATE products SET status = 'archived', updated_at = ? WHERE id IN (${placeholders})`,
      [nowIso(), ...productIds]
    );
    return res.changes;
  },

  async exportProductsCsv(shopId) {
    await ensureShopDataSeeded();
    const page = await this.getProductsPage(shopId, {
      page: 1,
      pageSize: 5000,
      stockFilter: 'all',
    });

    const header = [
      'Name',
      'SKU',
      'Barcode',
      'Category',
      'Brand',
      'Unit',
      'PurchasePriceTaka',
      'SellingPriceTaka',
      'WholesalePriceTaka',
      'Stock',
      'MinStock',
    ].join(',');

    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const lines = page.items.map((item) =>
      [
        escapeCsv(item.name),
        escapeCsv(item.sku),
        escapeCsv(item.barcode ?? ''),
        escapeCsv(item.categoryName),
        escapeCsv(item.brandName ?? ''),
        escapeCsv(item.baseUnit),
        (item.purchasePricePaisa / 100).toFixed(2),
        (item.sellingPricePaisa / 100).toFixed(2),
        (item.wholesalePricePaisa / 100).toFixed(2),
        String(item.currentStock),
        String(item.minStock),
      ].join(',')
    );

    return [header, ...lines].join('\n');
  },

  async importProductsCsv(shopId, userId, rows) {
    if (rows.length === 0) return 0;
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const ts = nowIso();

    const existingCats = await db.getAllAsync<{ id: string; name: string }>(
      'SELECT id, name FROM categories WHERE shop_id = ? AND deleted_at IS NULL',
      [shopId]
    );
    const catMap = new Map(existingCats.map((c) => [c.name.toLowerCase(), c.id]));

    const existingBrands = await db.getAllAsync<{ id: string; name: string }>(
      'SELECT id, name FROM brands WHERE shop_id = ? AND deleted_at IS NULL',
      [shopId]
    );
    const brandMap = new Map(existingBrands.map((b) => [b.name.toLowerCase(), b.id]));

    let imported = 0;

    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        let categoryId = catMap.get(row.categoryName.toLowerCase());
        if (!categoryId) {
          categoryId = createUuid();
          await db.runAsync(
            `INSERT INTO categories (id, shop_id, name, parent_id, sort_order, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, NULL, 99, ?, ?, NULL)`,
            [categoryId, shopId, row.categoryName, ts, ts]
          );
          catMap.set(row.categoryName.toLowerCase(), categoryId);
        }

        let brandId: string | null = null;
        if (row.brandName.trim()) {
          brandId = brandMap.get(row.brandName.toLowerCase()) ?? null;
          if (!brandId) {
            brandId = createUuid();
            await db.runAsync(
              `INSERT INTO brands (id, shop_id, name, created_at, updated_at, deleted_at)
               VALUES (?, ?, ?, ?, ?, NULL)`,
              [brandId, shopId, row.brandName, ts, ts]
            );
            brandMap.set(row.brandName.toLowerCase(), brandId);
          }
        }

        const productId = createUuid();
        await db.runAsync(
          `INSERT INTO products
            (id, shop_id, category_id, brand_id, name, sku, barcode, base_unit, pack_unit, pack_conversion_factor,
             purchase_price_paisa, selling_price_paisa, wholesale_price_paisa, min_stock, track_expiry, status, created_at, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?, ?, ?, ?, 0, 'active', ?, ?, NULL)`,
          [
            productId,
            shopId,
            categoryId,
            brandId,
            row.name,
            row.sku,
            row.barcode || null,
            row.baseUnit || 'পিস',
            row.purchasePricePaisa,
            row.sellingPricePaisa,
            row.wholesalePricePaisa,
            row.minStock,
            ts,
            ts,
          ]
        );

        if (row.initialStock > 0) {
          await db.runAsync(
            `INSERT INTO stock_movements
              (id, shop_id, product_id, variant_id, movement_type, quantity_delta, unit_cost_paisa, batch_number, expiry_date, reference_type, reference_id, note, created_by, created_at, updated_at, deleted_at)
             VALUES (?, ?, ?, NULL, 'OPENING', ?, ?, NULL, NULL, 'csv_import', ?, 'CSV আমদানি প্রারম্ভিক স্টক', ?, ?, ?, NULL)`,
            [
              createUuid(),
              shopId,
              productId,
              row.initialStock,
              row.purchasePricePaisa,
              productId,
              userId,
              ts,
              ts,
            ]
          );
        }

        imported += 1;
      }
    });

    return imported;
  },
};
