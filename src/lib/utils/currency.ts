import { Decimal } from 'decimal.js';

import { useSessionStore } from '@/lib/stores/session.store';

import {
  normalizeDigitsToEnglish,
  sanitizeNumericInput,
  toBengaliDigits,
} from './digits';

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
  const useBn =
    options.bengaliDigits ?? useSessionStore.getState().locale === 'bn';
  const { showDecimals = true, showSymbol = true } = options;

  const safePaisa = Number.isFinite(paisa) ? Math.round(paisa) : 0;
  const isNegative = safePaisa < 0;
  const absDecimal = new Decimal(Math.abs(safePaisa)).div(100);
  const fixed = showDecimals
    ? absDecimal.toFixed(2, Decimal.ROUND_HALF_UP)
    : absDecimal.toFixed(0, Decimal.ROUND_HALF_UP);

  const [intPart = '0', decPart] = fixed.split('.');
  const grouped = formatSouthAsianGrouping(intPart);
  const numberBody = decPart !== undefined ? `${grouped}.${decPart}` : grouped;
  const localizedBody = useBn
    ? toBengaliDigits(numberBody)
    : normalizeDigitsToEnglish(numberBody);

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

export function formatCompactPaisa(
  paisa: number,
  bengaliDigits?: boolean
): string {
  const useBn = bengaliDigits ?? useSessionStore.getState().locale === 'bn';
  const safePaisa = Number.isFinite(paisa) ? Math.round(paisa) : 0;
  const isNegative = safePaisa < 0;
  const absTaka = new Decimal(Math.abs(safePaisa)).div(100);
  const sign = isNegative ? '-' : '';

  const formatPart = (divisor: number, suffixBn: string, suffixEn: string) => {
    const val = absTaka
      .div(divisor)
      .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
      .toString()
      .replace(/\.0$/, '');
    const localized = useBn ? toBengaliDigits(val) : val;
    const suffix = useBn ? suffixBn : suffixEn;
    return `${sign}৳ ${localized} ${suffix}`;
  };

  if (absTaka.gte(10_000_000)) {
    return formatPart(10_000_000, 'কোটি', 'Cr');
  }
  if (absTaka.gte(100_000)) {
    return formatPart(100_000, 'লাখ', 'L');
  }
  if (absTaka.gte(1_000)) {
    return formatPart(1_000, 'হা.', 'K');
  }
  return formatPaisa(safePaisa, {
    showDecimals: false,
    showSymbol: true,
    bengaliDigits: useBn,
  });
}
