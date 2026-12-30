import type { StockMovementType } from '@/lib/types/common.types';

export type InventoryFilterStatus =
  | 'all'
  | 'in_stock'
  | 'low'
  | 'out'
  | 'expiring';

export interface InventoryItemSummary {
  readonly id: string;
  readonly shopId: string;
  readonly categoryName: string;
  readonly brandName: string | null;
  readonly name: string;
  readonly sku: string;
  readonly barcode: string | null;
  readonly baseUnit: string;
  readonly packUnit: string | null;
  readonly packConversionFactor: number;
  readonly purchasePricePaisa: number;
  readonly sellingPricePaisa: number;
  readonly minStock: number;
  readonly trackExpiry: boolean;
  readonly currentStock: number;
  readonly stockValueCostPaisa: number;
  readonly stockValueSellingPaisa: number;
  readonly nearestExpiryDate: string | null;
  readonly nearestBatchNumber: string | null;
}

export interface InventoryValuationSummary {
  readonly totalProducts: number;
  readonly totalUnits: number;
  readonly lowStockCount: number;
  readonly outOfStockCount: number;
  readonly expiringSoonCount: number;
  readonly totalCostValuePaisa: number;
  readonly totalSellingValuePaisa: number;
  readonly potentialProfitPaisa: number;
}

export interface InventoryOverviewData {
  readonly items: readonly InventoryItemSummary[];
  readonly valuation: InventoryValuationSummary;
}

export interface InventoryMovementRecord {
  readonly id: string;
  readonly productId: string;
  readonly productName: string;
  readonly baseUnit: string;
  readonly movementType: StockMovementType;
  readonly quantityDelta: number;
  readonly unitCostPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly referenceType: string | null;
  readonly referenceId: string | null;
  readonly note: string | null;
  readonly createdAt: string;
}

export interface ShopOption {
  readonly id: string;
  readonly name: string;
  readonly address: string;
}

export interface StockAdjustmentInput {
  readonly productId: string;
  readonly direction: 'in' | 'out';
  readonly unitMode: 'base' | 'pack';
  readonly quantity: number;
  readonly unitCostPaisa: number;
  readonly batchNumber?: string | null;
  readonly expiryDate?: string | null;
  readonly note: string;
}

export interface StockTransferInput {
  readonly productId: string;
  readonly targetType: 'branch_shop' | 'internal_location';
  readonly targetShopId?: string | null;
  readonly targetLocationLabel: string;
  readonly unitMode: 'base' | 'pack';
  readonly quantity: number;
  readonly note: string;
}
