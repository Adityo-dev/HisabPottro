import { Decimal } from 'decimal.js';

import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';

import { normalizeDigitsToEnglish, toBengaliDigits } from './digits';

const UNIT_EN_MAP: Record<string, string> = {
  পিস: 'pcs',
  টি: 'pcs',
  কেজি: 'kg',
  গ্রাম: 'g',
  লিটার: 'L',
  মিলি: 'ml',
  প্যাকেট: 'pkt',
  বোতল: 'btl',
  বস্তা: 'sack',
  বক্স: 'box',
  ডজন: 'doz',
  কার্টন: 'ctn',
  মিটার: 'm',
  পাতা: 'strip',
  জোড়া: 'pair',
};

export function localizeUnitName(unitName: string, locale?: AppLocale): string {
  const activeLocale = locale ?? useSessionStore.getState().locale;
  if (activeLocale === 'bn') {
    return unitName;
  }
  return UNIT_EN_MAP[unitName.trim()] ?? unitName;
}

export function formatNumber(
  value: number,
  options: {
    readonly decimals?: number;
    readonly bengaliDigits?: boolean;
  } = {}
): string {
  const useBn =
    options.bengaliDigits ?? useSessionStore.getState().locale === 'bn';
  const { decimals } = options;
  const safe = Number.isFinite(value) ? value : 0;

  const formatted =
    decimals !== undefined
      ? new Decimal(safe).toFixed(decimals, Decimal.ROUND_HALF_UP)
      : new Decimal(safe).toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toString();

  return useBn ? toBengaliDigits(formatted) : normalizeDigitsToEnglish(formatted);
}

export function formatQuantity(
  quantity: number,
  unitName?: string,
  bengaliDigits?: boolean
): string {
  const activeLocale =
    bengaliDigits === undefined
      ? useSessionStore.getState().locale
      : bengaliDigits
        ? 'bn'
        : 'en';
  const qtyText = formatNumber(quantity, { bengaliDigits });
  if (!unitName) {
    return qtyText;
  }
  const localizedUnit = localizeUnitName(unitName, activeLocale);
  return `${qtyText} ${localizedUnit}`;
}

export function formatPercent(
  value: number,
  decimals = 1,
  bengaliDigits?: boolean
): string {
  const text = formatNumber(value, { decimals, bengaliDigits }).replace(
    /\.0+$|\.০+$/,
    ''
  );
  return `${text}%`;
}
