import { formatCompactPaisa } from '@/lib/utils/currency';
import {
  formatDateBn,
  formatDateTimeBn,
  formatShortDateBn,
  getDateRange,
} from '@/lib/utils/date';
import { formatNumber, formatPercent, formatQuantity } from '@/lib/utils/number';
import { matchesSearch, normalizeSearchText } from '@/lib/utils/search';

describe('Formatting, date, and search utilities', () => {
  it('formats compact paisa amounts in Bengali', () => {
    expect(formatCompactPaisa(85000)).toBe('৳ ৮৫০');
    expect(formatCompactPaisa(1250000)).toBe('৳ ১২.৫ হা.');
    expect(formatCompactPaisa(15000000)).toBe('৳ ১.৫ লাখ');
  });

  it('formats numbers, quantities, and percentages in Bengali', () => {
    expect(formatNumber(12.5)).toBe('১২.৫');
    expect(formatQuantity(25, 'কেজি')).toBe('২৫ কেজি');
    expect(formatPercent(15)).toBe('১৫%');
    expect(formatPercent(12.45, 1)).toBe('১২.৫%');
  });

  it('formats Bengali dates and calculates preset ranges', () => {
    const sample = new Date(2026, 11, 25, 14, 30, 0);
    expect(formatDateBn(sample)).toBe('২৫ ডিসেম্বর ২০২৬');
    expect(formatShortDateBn(sample)).toBe('২৫ ডিসে');
    expect(formatDateTimeBn(sample)).toContain('২৫ ডিসে ২০২৬');

    const todayRange = getDateRange('today', sample);
    expect(new Date(todayRange.startIso).getHours()).toBe(0);
    expect(new Date(todayRange.endIso).getHours()).toBe(23);
  });

  it('matches bilingual product searches seamlessly', () => {
    expect(normalizeSearchText('  মিনিকেট   ৫ কেজি ')).toBe('মিনিকেট 5 কেজি');
    expect(matchesSearch('5 কেজি চাল', 'মিনিকেট চাল (৫ কেজি)', 'GRC-001')).toBe(
      true
    );
    expect(matchesSearch('890100100001', 'মিনিকেট চাল', '890100100001')).toBe(
      true
    );
    expect(matchesSearch('শ্যাম্পু', 'মিনিকেট চাল')).toBe(false);
  });
});
