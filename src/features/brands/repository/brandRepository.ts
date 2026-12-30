import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type { Brand, BrandFormValues } from '../types/brand.types';

interface BrandRow {
  id: string;
  shop_id: string;
  name: string;
  product_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface BrandRepository {
  list(shopId: string): Promise<readonly Brand[]>;
  create(shopId: string, values: BrandFormValues): Promise<Brand>;
  update(brandId: string, values: BrandFormValues): Promise<void>;
  remove(brandId: string): Promise<void>;
}

export const brandRepository: BrandRepository = {
  async list(shopId) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const rows = await db.getAllAsync<BrandRow>(
      `SELECT
        b.id,
        b.shop_id,
        b.name,
        (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.deleted_at IS NULL) as product_count,
        b.created_at,
        b.updated_at,
        b.deleted_at
       FROM brands b
       WHERE b.shop_id = ? AND b.deleted_at IS NULL
       ORDER BY b.name ASC`,
      [shopId]
    );

    return rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id,
      name: r.name,
      productCount: Number(r.product_count ?? 0),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      deletedAt: r.deleted_at,
    }));
  },

  async create(shopId, values) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const id = createUuid();
    const ts = nowIso();
    await db.runAsync(
      `INSERT INTO brands (id, shop_id, name, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, NULL)`,
      [id, shopId, values.name.trim(), ts, ts]
    );
    return {
      id,
      shopId,
      name: values.name.trim(),
      productCount: 0,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    };
  },

  async update(brandId, values) {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE brands SET name = ?, updated_at = ? WHERE id = ?`,
      [values.name.trim(), nowIso(), brandId]
    );
  },

  async remove(brandId) {
    const db = await getDatabase();
    const ts = nowIso();
    await db.runAsync(
      `UPDATE brands SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [ts, ts, brandId]
    );
  },
};
