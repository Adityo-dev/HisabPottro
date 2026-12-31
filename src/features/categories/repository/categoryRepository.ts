import { httpClient } from '@/lib/api/httpClient';

import type { Category, CategoryFormValues } from '../types/category.types';

interface BackendCategoryDto {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly parentName?: string | null;
  readonly sortOrder: number;
  readonly productCount?: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
}

function mapCategory(dto: BackendCategoryDto): Category {
  return {
    id: dto.id,
    shopId: dto.shopId,
    name: dto.name,
    parentId: dto.parentId ?? null,
    parentName: dto.parentName ?? null,
    sortOrder: dto.sortOrder ?? 0,
    productCount: Number(dto.productCount ?? 0),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: dto.deletedAt ?? null,
  };
}

export interface CategoryRepository {
  list(shopId: string): Promise<readonly Category[]>;
  create(shopId: string, values: CategoryFormValues): Promise<Category>;
  update(categoryId: string, values: CategoryFormValues): Promise<void>;
  remove(categoryId: string): Promise<void>;
}

export const categoryRepository: CategoryRepository = {
  async list(_shopId) {
    const items = await httpClient.get<BackendCategoryDto[]>(
      '/api/v1/products/categories'
    );
    return items.map(mapCategory);
  },

  async create(_shopId, values) {
    const created = await httpClient.post<BackendCategoryDto>(
      '/api/v1/products/categories',
      {
        name: values.name.trim(),
        parentId: values.parentId || null,
      }
    );
    return mapCategory(created);
  },

  async update(categoryId, values) {
    await httpClient.patch(`/api/v1/products/categories/${categoryId}`, {
      name: values.name.trim(),
      parentId: values.parentId || null,
    });
  },

  async remove(categoryId) {
    await httpClient.delete(`/api/v1/products/categories/${categoryId}`);
  },
};
