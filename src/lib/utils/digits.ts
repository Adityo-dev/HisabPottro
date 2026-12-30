import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';

const BENGALI_TO_ENGLISH: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const ENGLISH_TO_BENGALI: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

export function normalizeDigitsToEnglish(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => BENGALI_TO_ENGLISH[digit] ?? digit);
}

export function toBengaliDigits(value: string | number): string {
  const str = String(value);
  return str.replace(/[0-9]/g, (digit) => ENGLISH_TO_BENGALI[digit] ?? digit);
}

export function toLocaleDigits(
  value: string | number,
  locale?: AppLocale
): string {
  const activeLocale = locale ?? useSessionStore.getState().locale;
  const str = String(value);
  return activeLocale === 'bn'
    ? toBengaliDigits(str)
    : normalizeDigitsToEnglish(str);
}

export interface NumericSanitizeOptions {
  readonly allowDecimal?: boolean;
  readonly allowNegative?: boolean;
  readonly maxDecimals?: number;
}

export function sanitizeNumericInput(
  raw: string,
  options: NumericSanitizeOptions = {}
): string {
  const { allowDecimal = true, allowNegative = false, maxDecimals = 2 } = options;
  const normalized = normalizeDigitsToEnglish(raw).replace(/,/g, '').trim();

  let result = '';
  let hasDecimal = false;
  let decimalCount = 0;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (!ch) continue;

    if (ch === '-' && allowNegative && i === 0 && result.length === 0) {
      result += ch;
      continue;
    }

    if (ch === '.' && allowDecimal && !hasDecimal) {
      hasDecimal = true;
      result += result === '' || result === '-' ? '0.' : '.';
      continue;
    }

    if (ch >= '0' && ch <= '9') {
      if (hasDecimal) {
        if (decimalCount >= maxDecimals) continue;
        decimalCount += 1;
      }
      result += ch;
    }
  }

  return result;
}

export function parseBilingualNumber(raw: string): number | null {
  const cleaned = sanitizeNumericInput(raw, {
    allowDecimal: true,
    allowNegative: true,
    maxDecimals: 6,
  });
  if (cleaned === '' || cleaned === '-' || cleaned === '.') {
    return null;
  }
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseBilingualInt(raw: string): number | null {
  const cleaned = sanitizeNumericInput(raw, {
    allowDecimal: false,
    allowNegative: true,
  });
  if (cleaned === '' || cleaned === '-') {
    return null;
  }
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}
