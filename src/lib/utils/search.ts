import { normalizeDigitsToEnglish } from './digits';

export function normalizeSearchText(input: string): string {
  return normalizeDigitsToEnglish(input)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSearch(
  query: string,
  ...fields: readonly (string | null | undefined)[]
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  const haystack = fields
    .filter((item): item is string => Boolean(item))
    .map(normalizeSearchText)
    .join(' ');

  return tokens.every((token) => haystack.includes(token));
}
