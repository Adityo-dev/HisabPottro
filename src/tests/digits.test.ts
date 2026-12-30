import * as Crypto from 'expo-crypto';

import { createUuid } from '@/lib/utils/ids';
import {
  normalizeDigitsToEnglish,
  parseBilingualInt,
  parseBilingualNumber,
  sanitizeNumericInput,
  toBengaliDigits,
} from '@/lib/utils/digits';
import { formatPaisa, parseInputToPaisa } from '@/lib/utils/currency';

describe('Bilingual digits and paisa currency utilities', () => {
  it('converts Bengali digits to English digits', () => {
    expect(normalizeDigitsToEnglish('১২৫০.৭৫')).toBe('1250.75');
    expect(normalizeDigitsToEnglish('পণ্য ১০টি ও 5kg')).toBe('পণ্য 10টি ও 5kg');
  });

  it('converts English digits to Bengali digits', () => {
    expect(toBengaliDigits('1250.50')).toBe('১২৫০.৫০');
    expect(toBengaliDigits(408)).toBe('৪০৮');
  });

  it('sanitizes mixed Bengali and English numeric input', () => {
    expect(sanitizeNumericInput('৳ ১,২৫০.৫০')).toBe('1250.50');
    expect(sanitizeNumericInput('১২.৩৪৫', { maxDecimals: 2 })).toBe('12.34');
    expect(sanitizeNumericInput('-৫০', { allowNegative: true, allowDecimal: false })).toBe('-50');
  });

  it('parses bilingual integers and decimals safely', () => {
    expect(parseBilingualNumber('১,২৩০.৫০')).toBe(1230.5);
    expect(parseBilingualInt('০১৭১১')).toBe(1711);
    expect(parseBilingualNumber('')).toBeNull();
  });

  it('formats and parses integer paisa deterministically', () => {
    expect(formatPaisa(125000)).toBe('৳ ১,২৫০.০০');
    expect(formatPaisa(12500000)).toBe('৳ ১,২৫,০০০.০০');
    expect(formatPaisa(-550)).toBe('-৳ ৫.৫০');
    expect(parseInputToPaisa('১২৫০.৫০')).toBe(125050);
    expect(parseInputToPaisa('19.99')).toBe(1999);
  });

  it('generates valid v4 UUIDs even when Crypto.randomUUID fails in non-HTTPS LAN browsers', () => {
    const spy = jest.spyOn(Crypto, 'randomUUID').mockImplementation(() => {
      throw new TypeError('getCrypto(...).randomUUID is not a function');
    });
    const generated = createUuid();
    expect(generated).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
    spy.mockRestore();
  });
});
