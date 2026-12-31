import { httpClient } from '@/lib/api/httpClient';

import type { Brand, BrandFormValues } from '../types/brand.types';

interface BackendBrandDto {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly productCount?: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
}

function mapBrand(dto: BackendBrandDto): Brand {
  return {
    id: dto.id,
    shopId: dto.shopId,
    name: dto.name,
    productCount: Number(dto.productCount ?? 0),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: dto.deletedAt ?? null,
  };
}

export interface BrandRepository {
  list(shopId: string): Promise<readonly Brand[]>;
  create(shopId: string, values: BrandFormValues): Promise<Brand>;
  update(brandId: string, values: BrandFormValues): Promise<void>;
  remove(brandId: string): Promise<void>;
}

export const brandRepository: BrandRepository = {
  async list(_shopId) {
    const items = await httpClient.get<BackendBrandDto[]>(
      '/api/v1/products/brands'
    );
    return items.map(mapBrand);
  },

  async create(_shopId, values) {
    const created = await httpClient.post<BackendBrandDto>(
      '/api/v1/products/brands',
      { name: values.name.trim() }
    );
    return mapBrand(created);
  },

  async update(brandId, values) {
    await httpClient.patch(`/api/v1/products/brands/${brandId}`, {
      name: values.name.trim(),
    });
  },

  async remove(brandId) {
    await httpClient.delete(`/api/v1/products/brands/${brandId}`);
  },
};
