import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns';

import type { DashboardDatePreset } from '@/lib/stores/ui.store';

import { toBengaliDigits } from './digits';

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

const BENGALI_SHORT_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রি',
  'মে',
  'জুন',
  'জুলাই',
  'আগ',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
] as const;

function resolveDate(input: string | Date): Date | null {
  const date = typeof input === 'string' ? parseISO(input) : input;
  return isValid(date) ? date : null;
}

export function formatDateBn(input: string | Date, shortMonth = false): string {
  const date = resolveDate(input);
  if (!date) return '';
  const day = toBengaliDigits(date.getDate());
  const monthList = shortMonth ? BENGALI_SHORT_MONTHS : BENGALI_MONTHS;
  const month = monthList[date.getMonth()] ?? '';
  const year = toBengaliDigits(date.getFullYear());
  return `${day} ${month} ${year}`;
}

export function formatShortDateBn(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  const day = toBengaliDigits(date.getDate());
  const month = BENGALI_SHORT_MONTHS[date.getMonth()] ?? '';
  return `${day} ${month}`;
}

export function formatDateTimeBn(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  const datePart = formatDateBn(date, true);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'অপরাহ্ণ' : 'পূর্বাহ্ণ';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${datePart}, ${toBengaliDigits(hour12)}:${toBengaliDigits(minutes)} ${period}`;
}

export function formatIsoDateKey(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  return format(date, 'yyyy-MM-dd');
}

const BENGALI_WEEKDAYS_SHORT = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
] as const;

export function getWeekdayShortBn(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  return BENGALI_WEEKDAYS_SHORT[date.getDay()] ?? '';
}

export function getMonthShortBn(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  return BENGALI_SHORT_MONTHS[date.getMonth()] ?? '';
}

export interface DateRangeResult {
  readonly startIso: string;
  readonly endIso: string;
}

export function getDateRange(
  preset: DashboardDatePreset,
  referenceDate: Date = new Date()
): DateRangeResult {
  switch (preset) {
    case 'today':
      return {
        startIso: startOfDay(referenceDate).toISOString(),
        endIso: endOfDay(referenceDate).toISOString(),
      };
    case 'week':
      return {
        startIso: startOfWeek(referenceDate, { weekStartsOn: 6 }).toISOString(),
        endIso: endOfWeek(referenceDate, { weekStartsOn: 6 }).toISOString(),
      };
    case 'month':
      return {
        startIso: startOfMonth(referenceDate).toISOString(),
        endIso: endOfMonth(referenceDate).toISOString(),
      };
    case 'year':
      return {
        startIso: startOfYear(referenceDate).toISOString(),
        endIso: endOfYear(referenceDate).toISOString(),
      };
  }
}
