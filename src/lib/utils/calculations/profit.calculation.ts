import { Decimal } from 'decimal.js';

import { roundToPaisa } from './sales.calculation';

export function calculateLineGrossProfitPaisa(params: {
  readonly netRevenuePaisa: number;
  readonly costSnapshotPaisa: number;
  readonly baseQuantity: number;
}): number {
  const cogs = roundToPaisa(
    new Decimal(Math.max(0, params.costSnapshotPaisa)).mul(
      Math.max(0, params.baseQuantity)
    )
  );
  return Math.round(params.netRevenuePaisa) - cogs;
}

export function calculateGrossProfitPaisa(
  totalRevenuePaisa: number,
  totalCogsPaisa: number
): number {
  return Math.round(totalRevenuePaisa) - Math.round(totalCogsPaisa);
}

export function calculateNetProfitPaisa(
  grossProfitPaisa: number,
  totalExpensesPaisa: number
): number {
  return Math.round(grossProfitPaisa) - Math.round(totalExpensesPaisa);
}

export function calculateProfitMarginPercent(
  profitPaisa: number,
  revenuePaisa: number
): number {
  if (revenuePaisa <= 0) {
    return 0;
  }
  return new Decimal(profitPaisa)
    .div(revenuePaisa)
    .mul(100)
    .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
    .toNumber();
}
