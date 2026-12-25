import { Decimal } from 'decimal.js';

import { sanitizeNumericInput, toBengaliDigits } from './digits';

export interface CurrencyFormatOptions {
  readonly showDecimals?: boolean;
  readonly showSymbol?: boolean;
  readonly bengaliDigits?: boolean;
}

function formatSouthAsianGrouping(integerDigits: string): string {
  if (integerDigits.length <= 3) {
    return integerDigits;
  }
  const lastThree = integerDigits.slice(-3);
  const rest = integerDigits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRest},${lastThree}`;
}

export function paisaToDecimalTaka(paisa: number): Decimal {
  if (!Number.isSafeInteger(paisa)) {
    return new Decimal(Math.round(paisa)).div(100);
  }
  return new Decimal(paisa).div(100);
}

export function formatPaisa(
  paisa: number,
  options: CurrencyFormatOptions = {}
): string {
  const { showDecimals = true, showSymbol = true, bengaliDigits = true } = options;

  const safePaisa = Number.isFinite(paisa) ? Math.round(paisa) : 0;
  const isNegative = safePaisa < 0;
  const absDecimal = new Decimal(Math.abs(safePaisa)).div(100);
  const fixed = showDecimals
    ? absDecimal.toFixed(2, Decimal.ROUND_HALF_UP)
    : absDecimal.toFixed(0, Decimal.ROUND_HALF_UP);

  const [intPart = '0', decPart] = fixed.split('.');
  const grouped = formatSouthAsianGrouping(intPart);
  const numberBody = decPart !== undefined ? `${grouped}.${decPart}` : grouped;
  const localizedBody = bengaliDigits ? toBengaliDigits(numberBody) : numberBody;

  const sign = isNegative ? '-' : '';
  return showSymbol ? `${sign}৳ ${localizedBody}` : `${sign}${localizedBody}`;
}

export function parseInputToPaisa(raw: string): number {
  const cleaned = sanitizeNumericInput(raw, {
    allowDecimal: true,
    allowNegative: true,
    maxDecimals: 2,
  });

  if (cleaned === '' || cleaned === '-' || cleaned === '.') {
    return 0;
  }

  const decimalValue = new Decimal(cleaned);
  return decimalValue.mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}
