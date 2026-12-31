import { httpClient } from '@/lib/api/httpClient';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  BulkPriceUpdateInput,
  CreateProductInput,
  CreateVariantInput,
  CsvProductImportRow,
  PaginatedProductsResult,
  ProductDetail,
  ProductFilterParams,
  ProductListItem,
  ProductStatus,
  ProductStockMovementItem,
  ProductVariantItem,
} from '../types/product.types';

interface BackendProductDto {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly category?: { readonly id: string; readonly name: string } | null;
  readonly brandId: string | null;
  readonly brand?: { readonly id: string; readonly name: string } | null;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number | string;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number | string;
  readonly trackExpiry: boolean;
  readonly status: ProductStatus;
  readonly currentStock?: number;
  readonly variantCount?: number;
  readonly imageUrl?: string | null;
  readonly imagePublicId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly variants?: readonly ProductVariantItem[];
  readonly recentMovements?: readonly ProductStockMovementItem[];
}

function mapProduct(dto: BackendProductDto): ProductListItem {
  return {
    id: dto.id,
    shopId: dto.shopId,
    categoryId: dto.categoryId,
    categoryName: dto.category?.name ?? 'অন্যান্য',
    brandId: dto.brandId ?? null,
    brandName: dto.brand?.name ?? null,
    name: dto.name,
    sku: dto.sku,
    barcode: dto.barcode ?? null,
    baseUnit: dto.baseUnit,
    packUnit: dto.packUnit ?? null,
    packConversionFactor: Number(dto.packConversionFactor ?? 1),
    purchasePricePaisa: Math.round(dto.purchasePricePaisa),
    sellingPricePaisa: Math.round(dto.sellingPricePaisa),
    wholesalePricePaisa: Math.round(dto.wholesalePricePaisa),
    minStock: Number(dto.minStock ?? 0),
    trackExpiry: Boolean(dto.trackExpiry),
    status: dto.status ?? 'active',
    currentStock: Number(dto.currentStock ?? 0),
    variantCount: Number(dto.variantCount ?? dto.variants?.length ?? 0),
    imageUrl: dto.imageUrl ?? null,
    imagePublicId: dto.imagePublicId ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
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
  async getProductsPage(_shopId, params) {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const search = params.search?.trim()
      ? normalizeDigitsToEnglish(params.search.trim())
      : undefined;

    const res = await httpClient.requestEnvelope<BackendProductDto[]>(
      '/api/v1/products',
      {
        query: {
          page,
          limit: pageSize,
          ...(search ? { search } : {}),
          ...(params.categoryId ? { categoryId: params.categoryId } : {}),
          ...(params.brandId ? { brandId: params.brandId } : {}),
          stockFilter: params.stockFilter ?? 'all',
          sort: params.sort ?? 'name_asc',
        },
      }
    );

    const totalCount = res.meta?.total ?? res.data.length;
    const items = res.data.map(mapProduct);
    return {
      items,
      totalCount,
      page: res.meta?.page ?? page,
      pageSize: res.meta?.limit ?? pageSize,
      hasMore: page * pageSize < totalCount,
    };
  },

  async getProductById(productId) {
    try {
      const dto = await httpClient.get<BackendProductDto>(
        `/api/v1/products/${productId}`
      );
      return {
        ...mapProduct(dto),
        variants: dto.variants ?? [],
        recentMovements: (dto.recentMovements ?? []).map((m) => ({
          ...m,
          quantityDelta: Number(m.quantityDelta),
        })),
      };
    } catch {
      return null;
    }
  },

  async createProduct(_shopId, _userId, input) {
    const created = await httpClient.post<{ readonly id: string }>(
      '/api/v1/products',
      {
        categoryId: input.categoryId,
        brandId: input.brandId || null,
        name: input.name.trim(),
        sku: normalizeDigitsToEnglish(input.sku.trim()),
        barcode: input.barcode ? normalizeDigitsToEnglish(input.barcode.trim()) : null,
        baseUnit: input.baseUnit.trim(),
        packUnit: input.packUnit?.trim() || null,
        packConversionFactor: Math.max(1, input.packConversionFactor || 1),
        purchasePricePaisa: Math.round(input.purchasePricePaisa),
        sellingPricePaisa: Math.round(input.sellingPricePaisa),
        wholesalePricePaisa: Math.round(input.wholesalePricePaisa),
        minStock: Math.max(0, input.minStock),
        trackExpiry: Boolean(input.trackExpiry),
        openingStock: Math.max(0, input.initialStock ?? 0),
        batchNumber: input.batchNumber?.trim() || null,
        expiryDate: input.expiryDate?.trim() || null,
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.imagePublicId !== undefined
          ? { imagePublicId: input.imagePublicId }
          : {}),
      }
    );
    return created.id;
  },

  async updateProduct(productId, input) {
    await httpClient.patch(`/api/v1/products/${productId}`, {
      categoryId: input.categoryId,
      brandId: input.brandId || null,
      name: input.name.trim(),
      sku: normalizeDigitsToEnglish(input.sku.trim()),
      barcode: input.barcode ? normalizeDigitsToEnglish(input.barcode.trim()) : null,
      baseUnit: input.baseUnit.trim(),
      packUnit: input.packUnit?.trim() || null,
      packConversionFactor: Math.max(1, input.packConversionFactor || 1),
      purchasePricePaisa: Math.round(input.purchasePricePaisa),
      sellingPricePaisa: Math.round(input.sellingPricePaisa),
      wholesalePricePaisa: Math.round(input.wholesalePricePaisa),
      minStock: Math.max(0, input.minStock),
      trackExpiry: Boolean(input.trackExpiry),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.imagePublicId !== undefined
        ? { imagePublicId: input.imagePublicId }
        : {}),
    });
  },

  async archiveProduct(productId, archived) {
    await httpClient.patch(`/api/v1/products/${productId}`, {
      status: archived ? 'archived' : 'active',
    });
  },

  async addVariant(productId, input) {
    await httpClient.post(`/api/v1/products/${productId}/variants`, {
      name: input.name.trim(),
      sku: normalizeDigitsToEnglish(input.sku.trim()),
      barcode: input.barcode ? normalizeDigitsToEnglish(input.barcode.trim()) : null,
      size: input.size?.trim() || null,
      color: input.color?.trim() || null,
      weight: input.weight?.trim() || null,
      packaging: input.packaging?.trim() || null,
      purchasePricePaisa: Math.round(input.purchasePricePaisa),
      sellingPricePaisa: Math.round(input.sellingPricePaisa),
      wholesalePricePaisa: Math.round(input.wholesalePricePaisa),
    });
  },

  async deleteVariant(variantId) {
    await httpClient.delete(`/api/v1/products/variants/${variantId}`);
  },

  async bulkUpdatePrices(input) {
    if (input.productIds.length === 0) return 0;

    const isPercent =
      input.mode === 'percent_increase' || input.mode === 'percent_decrease';
    const isDecrease =
      input.mode === 'percent_decrease' || input.mode === 'fixed_decrease';
    const delta = isDecrease ? -Math.abs(input.value) : Math.abs(input.value);

    const res = await httpClient.post<{ readonly updatedCount: number }>(
      '/api/v1/products/bulk-price',
      {
        productIds: [...input.productIds],
        targetField: input.targetField,
        mode: isPercent ? 'percent' : 'fixed_paisa',
        delta,
      }
    );
    return res.updatedCount;
  },

  async bulkArchive(productIds) {
    if (productIds.length === 0) return 0;
    const res = await httpClient.post<{ readonly updatedCount: number }>(
      '/api/v1/products/bulk-archive',
      {
        productIds: [...productIds],
        archived: true,
      }
    );
    return res.updatedCount;
  },

  async exportProductsCsv(_shopId) {
    const allItems: ProductListItem[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const res = await httpClient.requestEnvelope<BackendProductDto[]>(
        '/api/v1/products',
        { query: { page, limit: 100, sort: 'name_asc' } }
      );
      allItems.push(...res.data.map(mapProduct));
      totalPages = res.meta?.totalPages ?? 1;
      page += 1;
    } while (page <= totalPages);

    const header =
      'name,category,brand,sku,barcode,baseUnit,purchaseBdt,sellingBdt,wholesaleBdt,stock,minStock';
    const lines = allItems.map((r) =>
      [
        `"${r.name.replace(/"/g, '""')}"`,
        `"${r.categoryName.replace(/"/g, '""')}"`,
        `"${(r.brandName ?? '').replace(/"/g, '""')}"`,
        r.sku,
        r.barcode ?? '',
        r.baseUnit,
        (r.purchasePricePaisa / 100).toFixed(2),
        (r.sellingPricePaisa / 100).toFixed(2),
        (r.wholesalePricePaisa / 100).toFixed(2),
        r.currentStock,
        r.minStock,
      ].join(',')
    );
    return [header, ...lines].join('\n');
  },

  async importProductsCsv(_shopId, _userId, rows) {
    if (rows.length === 0) return 0;
    const res = await httpClient.post<{ readonly importedCount: number }>(
      '/api/v1/products/import-csv',
      {
        rows: rows.map((row) => ({
          name: row.name.trim(),
          sku: normalizeDigitsToEnglish(row.sku.trim()),
          barcode: row.barcode ? normalizeDigitsToEnglish(row.barcode.trim()) : null,
          categoryName: row.categoryName.trim() || 'অন্যান্য',
          brandName: row.brandName.trim() || null,
          baseUnit: row.baseUnit.trim() || 'পিস',
          purchasePricePaisa: Math.round(row.purchasePricePaisa),
          sellingPricePaisa: Math.round(row.sellingPricePaisa),
          wholesalePricePaisa: Math.round(
            row.wholesalePricePaisa || row.sellingPricePaisa
          ),
          openingStock: Math.max(0, row.initialStock),
          minStock: Math.max(0, row.minStock),
        })),
      }
    );
    return res.importedCount;
  },
};
