import { Decimal } from 'decimal.js';

import { roundToPaisa } from './sales.calculation';

export function convertToBaseUnitQuantity(
  quantity: number,
  conversionFactor = 1
): number {
  const safeQty = Math.max(0, quantity);
  const safeFactor = conversionFactor > 0 ? conversionFactor : 1;
  return new Decimal(safeQty)
    .mul(safeFactor)
    .toDecimalPlaces(4, Decimal.ROUND_HALF_UP)
    .toNumber();
}

export function calculateStockValuePaisa(
  quantityInBaseUnit: number,
  unitCostPaisa: number
): number {
  if (quantityInBaseUnit <= 0 || unitCostPaisa <= 0) {
    return 0;
  }
  return roundToPaisa(new Decimal(quantityInBaseUnit).mul(unitCostPaisa));
}

export function calculateWeightedAverageCostPaisa(params: {
  readonly existingQty: number;
  readonly existingAvgCostPaisa: number;
  readonly incomingQty: number;
  readonly incomingUnitCostPaisa: number;
}): number {
  const { existingQty, existingAvgCostPaisa, incomingQty, incomingUnitCostPaisa } =
    params;

  if (incomingQty <= 0) {
    return Math.max(0, Math.round(existingAvgCostPaisa));
  }

  const safeExistingQty = Math.max(0, existingQty);
  const totalQty = new Decimal(safeExistingQty).plus(incomingQty);
  if (totalQty.lte(0)) {
    return Math.max(0, Math.round(incomingUnitCostPaisa));
  }

  const existingValue = new Decimal(safeExistingQty).mul(
    Math.max(0, existingAvgCostPaisa)
  );
  const incomingValue = new Decimal(incomingQty).mul(
    Math.max(0, incomingUnitCostPaisa)
  );

  return roundToPaisa(existingValue.plus(incomingValue).div(totalQty));
}

export function canFulfillStock(params: {
  readonly currentQty: number;
  readonly requestedBaseQty: number;
  readonly allowNegativeStock: boolean;
}): { readonly allowed: boolean; readonly remainingQty: number } {
  const remainingQty = new Decimal(params.currentQty)
    .minus(params.requestedBaseQty)
    .toDecimalPlaces(4, Decimal.ROUND_HALF_UP)
    .toNumber();

  if (params.allowNegativeStock) {
    return { allowed: true, remainingQty };
  }

  return {
    allowed: remainingQty >= 0,
    remainingQty,
  };
}
