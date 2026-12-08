import type { ProductSummary } from './types';

export const sortOptions = [
  {
    value: 'discover',
    label: 'Discover',
  },
  {
    value: 'new',
    label: 'New arrivals first',
  },
  {
    value: 'price-asc',
    label: 'Price: low to high',
  },
  {
    value: 'price-desc',
    label: 'Price: high to low',
  },
  {
    value: 'rating-desc',
    label: 'Top rated',
  },
  {
    value: 'name-asc',
    label: 'Name: A–Z',
  },
];

export function reconcileDiscoverOrder(
  ids: string[],
  saved: string[] = [],
  random = Math.random,
) {
  // Preserve this session's order; shuffle only catalogue items not already saved.
  const retained = [...new Set(saved)].filter((id) => ids.includes(id));
  const added = ids.filter((id) => !retained.includes(id));
  for (let i = added.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [added[i], added[j]] = [added[j]!, added[i]!];
  }

  return [...retained, ...added];
}

export function getDiscoverOrder(ids: string[]) {
  let saved: string[] = [];

  try {
    const parsed: unknown = JSON.parse(
      sessionStorage.getItem('wylderness.discover.v1') ?? '[]',
    );

    if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) {
      saved = parsed;
    }
  } catch {
    /* Ignore corrupt/blocked browser storage. */
  }

  const order = reconcileDiscoverOrder(ids, saved);

  try {
    sessionStorage.setItem('wylderness.discover.v1', JSON.stringify(order));
  } catch {
    /* Stable in-memory order still works. */
  }

  return order;
}

export function sortProducts(products: ProductSummary[], sort: string, order: string[]) {
  const copy = [...products];
  const tie = (a: ProductSummary, b: ProductSummary) => a.id.localeCompare(b.id);

  if (sort === 'price-asc') {
    return copy.sort((a, b) => a.startingPriceMinor - b.startingPriceMinor || tie(a, b));
  }

  if (sort === 'price-desc') {
    return copy.sort((a, b) => b.startingPriceMinor - a.startingPriceMinor || tie(a, b));
  }

  if (sort === 'rating-desc') {
    return copy.sort(
      (a, b) => (b.rating.average ?? -1) - (a.rating.average ?? -1) || tie(a, b),
    );
  }

  if (sort === 'name-asc') {
    return copy.sort((a, b) => a.name.localeCompare(b.name) || tie(a, b));
  }

  if (sort === 'new') {
    return copy.sort(
      (a, b) => Number(b.badge === 'New') - Number(a.badge === 'New') || tie(a, b),
    );
  }

  const rank = new Map(order.map((id, index) => [id, index]));

  return copy.sort(
    (a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || tie(a, b),
  );
}
