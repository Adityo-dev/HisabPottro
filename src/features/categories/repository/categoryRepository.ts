import { ensureShopDataSeeded } from '@/lib/db/seedShopData';
import { getDatabase } from '@/lib/db/sqlite';
import { createUuid, nowIso } from '@/lib/utils/ids';

import type { Category, CategoryFormValues } from '../types/category.types';

interface CategoryRow {
  id: string;
  shop_id: string;
  name: string;
  parent_id: string | null;
  parent_name: string | null;
  sort_order: number;
  product_count: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CategoryRepository {
  list(shopId: string): Promise<readonly Category[]>;
  create(shopId: string, values: CategoryFormValues): Promise<Category>;
  update(categoryId: string, values: CategoryFormValues): Promise<void>;
  remove(categoryId: string): Promise<void>;
}

export const categoryRepository: CategoryRepository = {
  async list(shopId) {
    await ensureShopDataSeeded();
    const db = await getDatabase();
    const rows = await db.getAllAsync<CategoryRow>(
      `SELECT
        c.id,
        c.shop_id,
        c.name,
        c.parent_id,
        p.name as parent_name,
        c.sort_order,
        (SELECT COUNT(*) FROM products pr WHERE pr.category_id = c.id AND pr.deleted_at IS NULL) as product_count,
        c.created_at,
        c.updated_at,
        c.deleted_at
       FROM categories c
       LEFT JOIN categories p ON p.id = c.parent_id
       WHERE c.shop_id = ? AND c.deleted_at IS NULL
       ORDER BY c.sort_order ASC, c.name ASC`,
      [shopId]
    );

    return rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id,
      name: r.name,
      parentId: r.parent_id,
      parentName: r.parent_name,
      sortOrder: r.sort_order,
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
    const maxRow = await db.getFirstAsync<{ max_order: number | null }>(
      'SELECT MAX(sort_order) as max_order FROM categories WHERE shop_id = ?',
      [shopId]
    );
    const sortOrder = (maxRow?.max_order ?? 0) + 1;
    const parentId = values.parentId || null;

    await db.runAsync(
      `INSERT INTO categories
        (id, shop_id, name, parent_id, sort_order, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
      [id, shopId, values.name.trim(), parentId, sortOrder, ts, ts]
    );

    return {
      id,
      shopId,
      name: values.name.trim(),
      parentId,
      parentName: null,
      sortOrder,
      productCount: 0,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    };
  },

  async update(categoryId, values) {
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE categories SET name = ?, parent_id = ?, updated_at = ? WHERE id = ?`,
      [values.name.trim(), values.parentId || null, nowIso(), categoryId]
    );
  },

  async remove(categoryId) {
    const db = await getDatabase();
    const ts = nowIso();
    await db.runAsync(
      `UPDATE categories SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [ts, ts, categoryId]
    );
  },
};
