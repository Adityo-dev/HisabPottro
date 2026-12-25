import { Decimal } from 'decimal.js';

import { toBengaliDigits } from './digits';

export function formatNumber(
  value: number,
  options: {
    readonly decimals?: number;
    readonly bengaliDigits?: boolean;
  } = {}
): string {
  const { decimals, bengaliDigits = true } = options;
  const safe = Number.isFinite(value) ? value : 0;

  const formatted =
    decimals !== undefined
      ? new Decimal(safe).toFixed(decimals, Decimal.ROUND_HALF_UP)
      : new Decimal(safe).toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toString();

  return bengaliDigits ? toBengaliDigits(formatted) : formatted;
}

export function formatQuantity(
  quantity: number,
  unitName?: string,
  bengaliDigits = true
): string {
  const qtyText = formatNumber(quantity, { bengaliDigits });
  return unitName ? `${qtyText} ${unitName}` : qtyText;
}

export function formatPercent(
  value: number,
  decimals = 1,
  bengaliDigits = true
): string {
  const text = formatNumber(value, { decimals, bengaliDigits }).replace(/\.0+$|\.০+$/, '');
  return `${text}%`;
}
