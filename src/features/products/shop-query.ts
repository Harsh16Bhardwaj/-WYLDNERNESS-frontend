import type { CategoriesResponse } from './types';
import { sortOptions } from './sorting';

const repeatedKeys = ['color', 'size', 'activity'] as const;
const pricePattern = /^\d+(?:\.\d{1,2})?$/;

// The URL owns committed filters. Drop obsolete values using the current API metadata.
export function cleanShopParams(
  params: URLSearchParams,
  metadata: CategoriesResponse,
  category?: string,
) {
  const next = new URLSearchParams();
  const q = params.get('q')?.trim().slice(0, 120);

  if (q) {
    next.set('q', q);
  }

  const allowed = {
    color: metadata.filterOptions.colors.map((color) => color.value),
    size: metadata.categories.find((item) => item.slug === category)?.sizes ?? [],
    activity: metadata.filterOptions.activities,
  };
  for (const key of repeatedKeys) {
    [...new Set(params.getAll(key))]
      .filter((value) => allowed[key].includes(value))
      .sort()
      .forEach((value) => next.append(key, value));
  }

  for (const key of ['minPrice', 'maxPrice']) {
    const value = params.get(key);

    if (
      value &&
      pricePattern.test(value) &&
      Number.isSafeInteger(Math.round(Number(value) * 100))
    ) {
      next.set(key, value);
    }
  }

  if (Number(next.get('minPrice') ?? 0) > Number(next.get('maxPrice') ?? Infinity)) {
    next.delete('minPrice');
    next.delete('maxPrice');
  }

  const inStock = params.get('inStock');

  if (inStock === 'true' || inStock === 'false') {
    next.set('inStock', inStock);
  }

  const quick = params.get('quick');

  if (quick === 'new' || quick === 'archive') {
    next.set('quick', quick);
  }

  const sort = params.get('sort');

  if (sort && sort !== 'discover' && sortOptions.some((option) => option.value === sort)) {
    next.set('sort', sort);
  }

  return next;
}

export function buildProductQuery(params: URLSearchParams, group?: string, category?: string) {
  const next = new URLSearchParams(params);
  next.delete('sort');
  // Sorting happens in the browser and must not trigger a different API query.
  if (group) {
    next.set('collectionGroup', group);
  }

  if (category) {
    next.set('category', category);
  }

  next.sort();

  return next.toString();
}

export function toggleQueryValues(params: URLSearchParams, key: string, values: string[]) {
  const next = new URLSearchParams(params);
  const current = next.getAll(key);
  const selected = values.some((value) => current.includes(value));
  const updated = selected
    ? current.filter((value) => !values.includes(value))
    : [...new Set([...current, ...values])];
  next.delete(key);
  updated.forEach((value) => next.append(key, value));

  return next;
}
