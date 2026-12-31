export type ProductStatus = 'active' | 'archived';

export type ProductStockFilter =
  | 'all'
  | 'in_stock'
  | 'low'
  | 'out'
  | 'archived';

export type ProductSortOption =
  | 'name_asc'
  | 'price_asc'
  | 'price_desc'
  | 'stock_asc'
  | 'newest';

export interface ProductFilterParams {
  readonly search?: string;
  readonly categoryId?: string | null;
  readonly brandId?: string | null;
  readonly stockFilter?: ProductStockFilter;
  readonly sort?: ProductSortOption;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface ProductListItem {
  readonly id: string;
  readonly shopId: string;
  readonly categoryId: string;
  readonly categoryName: string;
  readonly brandId: string | null;
  readonly brandName: string | null;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number;
  readonly trackExpiry: boolean;
  readonly status: ProductStatus;
  readonly currentStock: number;
  readonly variantCount: number;
  readonly imageUrl?: string | null;
  readonly imagePublicId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PaginatedProductsResult {
  readonly items: readonly ProductListItem[];
  readonly totalCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly hasMore: boolean;
}

export interface ProductVariantItem {
  readonly id: string;
  readonly productId: string;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly size: string | null;
  readonly color: string | null;
  readonly weight: string | null;
  readonly packaging: string | null;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
}

export interface ProductStockMovementItem {
  readonly id: string;
  readonly movementType: string;
  readonly quantityDelta: number;
  readonly unitCostPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly note: string | null;
  readonly createdAt: string;
}

export interface ProductDetail extends ProductListItem {
  readonly variants: readonly ProductVariantItem[];
  readonly recentMovements: readonly ProductStockMovementItem[];
}

export interface CreateProductInput {
  readonly name: string;
  readonly categoryId: string;
  readonly brandId: string | null;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly minStock: number;
  readonly trackExpiry: boolean;
  readonly initialStock?: number;
  readonly batchNumber?: string | null;
  readonly expiryDate?: string | null;
  readonly imageUrl?: string | null;
  readonly imagePublicId?: string | null;
}

export interface CreateVariantInput {
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly size: string | null;
  readonly color: string | null;
  readonly weight: string | null;
  readonly packaging: string | null;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
}

export type BulkPriceTargetField =
  | 'selling_price_paisa'
  | 'wholesale_price_paisa'
  | 'purchase_price_paisa';

export type BulkPriceAdjustmentMode =
  | 'percent_increase'
  | 'percent_decrease'
  | 'fixed_increase'
  | 'fixed_decrease';

export interface BulkPriceUpdateInput {
  readonly productIds: readonly string[];
  readonly targetField: BulkPriceTargetField;
  readonly mode: BulkPriceAdjustmentMode;
  readonly value: number;
}

export interface CsvProductImportRow {
  readonly name: string;
  readonly categoryName: string;
  readonly brandName: string;
  readonly sku: string;
  readonly barcode: string;
  readonly baseUnit: string;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly wholesalePricePaisa: number;
  readonly initialStock: number;
  readonly minStock: number;
}
