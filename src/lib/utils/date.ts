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

import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';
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

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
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

const ENGLISH_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const BENGALI_WEEKDAYS_SHORT = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
] as const;

const ENGLISH_WEEKDAYS_SHORT = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

function resolveDate(input: string | Date): Date | null {
  const date = typeof input === 'string' ? parseISO(input) : input;
  return isValid(date) ? date : null;
}

export function formatDateBn(
  input: string | Date,
  shortMonth = false,
  locale?: AppLocale
): string {
  const date = resolveDate(input);
  if (!date) return '';
  const activeLocale = locale ?? useSessionStore.getState().locale;

  if (activeLocale === 'en') {
    const monthList = shortMonth ? ENGLISH_SHORT_MONTHS : ENGLISH_MONTHS;
    const month = monthList[date.getMonth()] ?? '';
    return `${date.getDate()} ${month} ${date.getFullYear()}`;
  }

  const day = toBengaliDigits(date.getDate());
  const monthList = shortMonth ? BENGALI_SHORT_MONTHS : BENGALI_MONTHS;
  const month = monthList[date.getMonth()] ?? '';
  const year = toBengaliDigits(date.getFullYear());
  return `${day} ${month} ${year}`;
}

export function formatShortDateBn(
  input: string | Date,
  locale?: AppLocale
): string {
  const date = resolveDate(input);
  if (!date) return '';
  const activeLocale = locale ?? useSessionStore.getState().locale;

  if (activeLocale === 'en') {
    const month = ENGLISH_SHORT_MONTHS[date.getMonth()] ?? '';
    return `${date.getDate()} ${month}`;
  }

  const day = toBengaliDigits(date.getDate());
  const month = BENGALI_SHORT_MONTHS[date.getMonth()] ?? '';
  return `${day} ${month}`;
}

export function formatDateTimeBn(
  input: string | Date,
  locale?: AppLocale
): string {
  const date = resolveDate(input);
  if (!date) return '';
  const activeLocale = locale ?? useSessionStore.getState().locale;
  const datePart = formatDateBn(date, true, activeLocale);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;

  if (activeLocale === 'en') {
    const period = hours >= 12 ? 'PM' : 'AM';
    return `${datePart}, ${hour12}:${minutes} ${period}`;
  }

  const period = hours >= 12 ? 'অপরাহ্ণ' : 'পূর্বাহ্ণ';
  return `${datePart}, ${toBengaliDigits(hour12)}:${toBengaliDigits(minutes)} ${period}`;
}

export function formatIsoDateKey(input: string | Date): string {
  const date = resolveDate(input);
  if (!date) return '';
  return format(date, 'yyyy-MM-dd');
}

export function getWeekdayShortBn(
  input: string | Date,
  locale?: AppLocale
): string {
  const date = resolveDate(input);
  if (!date) return '';
  const activeLocale = locale ?? useSessionStore.getState().locale;
  return activeLocale === 'en'
    ? (ENGLISH_WEEKDAYS_SHORT[date.getDay()] ?? '')
    : (BENGALI_WEEKDAYS_SHORT[date.getDay()] ?? '');
}

export function getMonthShortBn(
  input: string | Date,
  locale?: AppLocale
): string {
  const date = resolveDate(input);
  if (!date) return '';
  const activeLocale = locale ?? useSessionStore.getState().locale;
  return activeLocale === 'en'
    ? (ENGLISH_SHORT_MONTHS[date.getMonth()] ?? '')
    : (BENGALI_SHORT_MONTHS[date.getMonth()] ?? '');
}

export const formatDate = formatDateBn;
export const formatShortDate = formatShortDateBn;
export const formatDateTime = formatDateTimeBn;
export const getWeekdayShort = getWeekdayShortBn;
export const getMonthShort = getMonthShortBn;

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
