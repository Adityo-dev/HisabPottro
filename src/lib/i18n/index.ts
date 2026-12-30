import { useMemo } from 'react';

import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';
import { toLocaleDigits } from '@/lib/utils/digits';

import { bn, type TranslationDictionary } from './locales/bn';
import { en } from './locales/en';

type Join<K, P> = K extends string
  ? P extends string
    ? `${K}.${P}`
    : never
  : never;

type Leaves<T> = {
  [K in keyof T]: T[K] extends Record<string, unknown> ? Join<K, Leaves<T[K]>> : K;
}[keyof T];

export type TranslationKey = Leaves<TranslationDictionary>;
export type TranslationParams = Record<string, string | number>;

const DICTIONARIES: Record<AppLocale, TranslationDictionary> = { bn, en };

function getNestedValue(
  dict: TranslationDictionary,
  key: string
): string {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

export function translate(
  key: TranslationKey,
  params?: TranslationParams,
  localeOverride?: AppLocale
): string {
  const activeLocale = localeOverride ?? useSessionStore.getState().locale;
  const dict = DICTIONARIES[activeLocale];
  let message = getNestedValue(dict, key);

  if (params) {
    for (const [paramKey, rawVal] of Object.entries(params)) {
      const strVal =
        typeof rawVal === 'number'
          ? toLocaleDigits(rawVal, activeLocale)
          : String(rawVal);
      message = message.replace(
        new RegExp(`\\{\\{${paramKey}\\}\\}`, 'g'),
        strVal
      );
    }
  }
  return message;
}

export function biText(
  bnText: string,
  enText: string,
  localeOverride?: AppLocale
): string {
  const activeLocale = localeOverride ?? useSessionStore.getState().locale;
  return activeLocale === 'en' ? enText : bnText;
}

export function useTranslation() {
  const locale = useSessionStore((s) => s.locale);

  return useMemo(
    () => ({
      locale,
      isBn: locale === 'bn',
      t: (key: TranslationKey, params?: TranslationParams) =>
        translate(key, params, locale),
      bi: (bnText: string, enText: string) =>
        locale === 'en' ? enText : bnText,
      digits: (val: string | number) => toLocaleDigits(val, locale),
    }),
    [locale]
  );
}
