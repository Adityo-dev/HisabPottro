import { addDays } from 'date-fns';

import { httpClient } from '@/lib/api/httpClient';
import { getDatabase } from '@/lib/db/sqlite';
import type { StockMovementType } from '@/lib/types/common.types';
import { formatIsoDateKey } from '@/lib/utils/date';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import type {
  InventoryFilterStatus,
  InventoryItemSummary,
  InventoryMovementRecord,
  InventoryOverviewData,
  InventoryValuationSummary,
  ShopOption,
  StockAdjustmentInput,
  StockTransferInput,
} from '../types/inventory.types';

interface BackendInventoryResponse {
  readonly valuation: InventoryValuationSummary;
  readonly items: readonly InventoryItemSummary[];
}

interface BackendMovementDto {
  readonly id: string;
  readonly productId: string;
  readonly product?: {
    readonly id: string;
    readonly name: string;
    readonly baseUnit: string;
  };
  readonly movementType: StockMovementType;
  readonly quantityDelta: number | string;
  readonly unitCostPaisa: number;
  readonly batchNumber: string | null;
  readonly expiryDate: string | null;
  readonly referenceType: string | null;
  readonly referenceId: string | null;
  readonly note: string | null;
  readonly createdAt: string;
}

export async function isNegativeStockAllowed(shopId: string): Promise<boolean> {
  try {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ allow_negative_stock: number }>(
      `SELECT allow_negative_stock FROM shop_settings
       WHERE shop_id = ? AND deleted_at IS NULL`,
      [shopId]
    );
    return row?.allow_negative_stock === 1;
  } catch {
    return false;
  }
}

export const inventoryRepository = {
  async getInventoryOverview(
    _shopId: string,
    params?: { search?: string; filter?: InventoryFilterStatus }
  ): Promise<InventoryOverviewData> {
    const data = await httpClient.get<BackendInventoryResponse>(
      '/api/v1/inventory'
    );
    const soonCutoffKey = formatIsoDateKey(addDays(new Date(), 45));
    const query = normalizeDigitsToEnglish(params?.search?.trim() ?? '').toLowerCase();
    const filter = params?.filter ?? 'all';

    const filtered = data.items.filter((item) => {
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

    return {
      items: filtered,
      valuation: data.valuation,
    };
  },

  async getMovementHistory(
    _shopId: string,
    params?: { productId?: string; movementFilter?: string; search?: string }
  ): Promise<readonly InventoryMovementRecord[]> {
    const search = params?.search?.trim()
      ? normalizeDigitsToEnglish(params.search.trim())
      : undefined;

    const res = await httpClient.requestEnvelope<BackendMovementDto[]>(
      '/api/v1/inventory/movements',
      {
        query: {
          page: 1,
          limit: 100,
          ...(params?.productId ? { productId: params.productId } : {}),
          movementFilter: params?.movementFilter || 'all',
          ...(search ? { search } : {}),
        },
      }
    );

    return res.data.map((row) => ({
      id: row.id,
      productId: row.productId,
      productName: row.product?.name ?? 'পণ্য',
      baseUnit: row.product?.baseUnit ?? 'পিস',
      movementType: row.movementType,
      quantityDelta: Number(row.quantityDelta),
      unitCostPaisa: Math.round(row.unitCostPaisa),
      batchNumber: row.batchNumber ?? null,
      expiryDate: row.expiryDate ?? null,
      referenceType: row.referenceType ?? null,
      referenceId: row.referenceId ?? null,
      note: row.note ?? null,
      createdAt: row.createdAt,
    }));
  },

  async getOtherShops(_currentShopId: string): Promise<readonly ShopOption[]> {
    return [];
  },

  async adjustStock(
    _shopId: string,
    _userId: string,
    input: StockAdjustmentInput
  ): Promise<void> {
    await httpClient.post('/api/v1/inventory/adjustments', {
      productId: input.productId,
      direction: input.direction,
      unitMode: input.unitMode,
      quantity: input.quantity,
      unitCostPaisa: Math.round(input.unitCostPaisa),
      batchNumber: input.batchNumber?.trim() || null,
      expiryDate: input.expiryDate?.trim() || null,
      note: input.note.trim(),
    });
  },

  async transferStock(
    _shopId: string,
    _userId: string,
    input: StockTransferInput
  ): Promise<void> {
    await httpClient.post('/api/v1/inventory/transfers', {
      productId: input.productId,
      targetLocationLabel: input.targetLocationLabel.trim(),
      unitMode: input.unitMode,
      quantity: input.quantity,
      note: input.note.trim(),
    });
  },
};
