import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { explorerOptions } from '../../features/preferences/options';
import { toggleQueryValues } from '../../features/products/shop-query';
import type { CategoriesResponse } from '../../features/products/types';
import { CategorySketch } from '../Illustrations';

export function ShopSearch({
  query,
  commit,
  live = true,
}: {
  query: string;
  commit: (value: string, replace?: boolean) => void;
  live?: boolean;
}) {
  const [draft, setDraft] = useState(query);
  const inputId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestCommit = useRef(commit);

  function cancelPending() {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }

  useEffect(() => {
    latestCommit.current = commit;
  }, [commit]);

  // Follow URL changes such as Back/Forward or leaving the shop.
  useEffect(() => {
    cancelPending();
    setDraft(query);
  }, [query]);

  useEffect(() => cancelPending, []);

  // Only user edits schedule URL writes. Restoring a URL must never submit an old draft.
  function change(value: string) {
    cancelPending();
    setDraft(value);
    if (live && value.trim() !== query) {
      timer.current = setTimeout(() => {
        timer.current = null;
        latestCommit.current(value, true);
      }, 300);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    cancelPending();
    commit(draft);
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="flex min-h-11 w-full items-center rounded-lg border border-control bg-white transition focus-within:border-ink focus-within:ring-4 focus-within:ring-pine/20"
    >
      <FiSearch className="ml-4 shrink-0 text-muted" aria-hidden="true" />
      <label className="sr-only" htmlFor={inputId}>
        Search gear
      </label>
      <input
        id={inputId}
        value={draft}
        onChange={(event) => {
          change(event.target.value);
        }}
        maxLength={120}
        placeholder="Search jackets, tents, packs…"
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none focus-visible:outline-none"
      />
      {draft && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            cancelPending();
            setDraft('');
            commit('');
          }}
          className="mr-1 flex h-9 w-9 items-center justify-center rounded-full hover:bg-accent-light"
        >
          <FiX />
        </button>
      )}
    </form>
  );
}

export const collectionImages: Record<string, string> = {
  '': '/editorial/mountains.jpg',
  wear: '/brand/explorer/wear.webp',
  carry: '/brand/explorer/carry.webp',
  dwell: '/brand/explorer/dwell.webp',
};

export interface CollectionLink {
  id: string;
  to: string;
  name: string;
  note: string;
  active?: boolean;
}

// The four fixed ways into the catalogue, set into the page rather than floating as chips.
export function CollectionRow({ items }: { items: CollectionLink[] }) {
  return (
    <nav
      aria-label="Shop by collection"
      className="grid grid-cols-2 border-y border-line sm:grid-cols-4"
    >
      {items.map((item, index) => (
        <Link
          key={item.id}
          to={item.to}
          aria-current={item.active ? 'page' : undefined}
          className={`group flex items-center gap-3 px-3 py-4 transition-colors hover:bg-white sm:px-5 ${index ? 'sm:border-l sm:border-line' : ''} ${index % 2 ? 'border-l border-line' : ''} ${index > 1 ? 'border-t border-line sm:border-t-0' : ''} ${item.active ? 'bg-white' : ''}`}
        >
          <img
            src={collectionImages[item.id] ?? collectionImages['']}
            alt=""
            className="h-12 w-12 shrink-0 rounded-md object-cover sm:h-14 sm:w-14"
          />
          <span className="min-w-0">
            <strong
              className={`block font-display text-[15px] font-medium ${item.active ? 'text-pine underline underline-offset-4' : 'group-hover:text-pine'}`}
            >
              {item.name} ↗
            </strong>
            <small className="block truncate text-xs text-muted">{item.note}</small>
          </span>
        </Link>
      ))}
    </nav>
  );
}

// Every category as a sketched tile: one tap from the top of the shop.
const featuredCategories = [
  'outerwear',
  'bottoms',
  'footwear',
  'packs',
  'shelter',
  'sleep',
  'camp-kitchen',
];

export function CategoryNavigation({
  metadata,
  category,
  target,
}: {
  metadata: CategoriesResponse;
  category?: string;
  target: (path: string) => string;
}) {
  // One row of eight: all gear plus the main categories. A category opened from the menu
  // takes the last place so the current page is always visible.
  const featured = featuredCategories.includes(category ?? '')
    ? featuredCategories
    : [
        ...featuredCategories.slice(0, -1),
        ...(category ? [category] : featuredCategories.slice(-1)),
      ];
  const tiles = [
    { id: 'all', slug: 'all', name: 'All gear', to: target('/shop'), active: !category },
    ...featured.flatMap((slug) => {
      const item = metadata.categories.find((entry) => entry.slug === slug);

      return item
        ? [
            {
              id: item.id,
              slug,
              name: item.name,
              to: target(`/shop/${item.collectionGroup}/${slug}`),
              active: slug === category,
            },
          ]
        : [];
    }),
  ];

  return (
    <nav
      aria-label="Categories"
      className="mx-auto mb-6 flex max-w-4xl justify-between gap-1 overflow-x-auto px-2 pb-2 [scrollbar-width:none] lg:px-8"
    >
      {tiles.map((tile) => (
        <Link
          key={tile.id}
          to={tile.to}
          aria-current={tile.active ? 'page' : undefined}
          className="group flex w-20 shrink-0 flex-col items-center text-center"
        >
          <span
            className={`grid h-16 w-16 place-items-center rounded-full bg-white transition ${tile.active ? 'ring-2 ring-pine' : 'ring-1 ring-line group-hover:ring-pine/50'}`}
          >
            <CategorySketch
              slug={tile.slug}
              className="h-15 w-15 transition-transform duration-300 group-hover:scale-110"
            />
          </span>
          <span
            className={`mt-2 text-xs leading-tight ${tile.active ? 'font-semibold text-pine' : 'text-ink/80'}`}
          >
            {tile.name}
          </span>
        </Link>
      ))}
    </nav>
  );
}

type FiltersProps = {
  metadata: CategoriesResponse;
  category?: string;
  params: URLSearchParams;
  update: (params: URLSearchParams) => void;
};

export function FilterSidebar({ metadata, category, params, update }: FiltersProps) {
  const sizes = metadata.categories.find((item) => item.slug === category)?.sizes ?? [];
  function setPrices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams(params);
    for (const key of ['minPrice', 'maxPrice']) {
      const value = String(form.get(key) ?? '').trim();

      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }

    const maximum = event.currentTarget.elements.namedItem('maxPrice') as HTMLInputElement;

    if (
      next.has('minPrice') &&
      next.has('maxPrice') &&
      Number(next.get('minPrice')) > Number(next.get('maxPrice'))
    ) {
      maximum.setCustomValidity('Maximum price must be at least the minimum.');
      maximum.reportValidity();

      return;
    }

    update(next);
  }

  return (
    <div className="space-y-5 text-sm">
      <details open className="filter-section">
        <summary>
          Price range <span className="font-sans text-xs font-normal text-muted">INR</span>
        </summary>
        <form
          onSubmit={setPrices}
          onInput={(event) =>
            (
              event.currentTarget.elements.namedItem('maxPrice') as HTMLInputElement
            ).setCustomValidity('')
          }
          key={`${params.get('minPrice')}:${params.get('maxPrice')}`}
          className="mt-4"
        >
          <div className="flex gap-2">
            <label className="min-w-0 flex-1 text-xs text-muted">
              Minimum
              <input
                aria-label="Minimum price in rupees"
                type="number"
                name="minPrice"
                min="0"
                step="0.01"
                defaultValue={params.get('minPrice') ?? ''}
                placeholder={String(Math.floor(metadata.filterOptions.priceRangeMinor.min / 100))}
                className="mt-1 w-full rounded-lg border border-control bg-white p-2 text-sm text-ink"
              />
            </label>
            <label className="min-w-0 flex-1 text-xs text-muted">
              Maximum
              <input
                aria-label="Maximum price in rupees"
                type="number"
                name="maxPrice"
                min="0"
                step="0.01"
                defaultValue={params.get('maxPrice') ?? ''}
                placeholder={String(Math.ceil(metadata.filterOptions.priceRangeMinor.max / 100))}
                className="mt-1 w-full rounded-lg border border-control bg-white p-2 text-sm text-ink"
              />
            </label>
          </div>
          <button className="button-secondary mt-3 min-h-9 w-full py-1.5 text-xs">
            Apply price range
          </button>
        </form>
      </details>
      <details open className="filter-section">
        <summary>Colour</summary>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {metadata.filterOptions.colors.map((color) => (
            <label key={color.value} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={params.getAll('color').includes(color.value)}
                onChange={() => update(toggleQueryValues(params, 'color', [color.value]))}
              />
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-ink/20"
                style={{ background: color.hex }}
              />
              {color.label}
            </label>
          ))}
        </div>
      </details>
      {sizes.length > 1 && (
        <details open className="filter-section">
          <summary>Size / capacity</summary>
          <div className="mt-4 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                type="button"
                key={size}
                aria-pressed={params.getAll('size').includes(size)}
                onClick={() => update(toggleQueryValues(params, 'size', [size]))}
                className="pill justify-center"
              >
                {size}
              </button>
            ))}
          </div>
        </details>
      )}
      <details open className="filter-section">
        <summary>Activity</summary>
        <div className="mt-4 space-y-3">
          {explorerOptions.activities.map((option) => (
            <label key={option.label} className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={option.values.some((value) => params.getAll('activity').includes(value))}
                onChange={() => update(toggleQueryValues(params, 'activity', option.values))}
              />
              {option.label}
            </label>
          ))}
        </div>
      </details>
      <details open className="filter-section">
        <summary>Availability</summary>
        <label className="mt-4 flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={params.get('inStock') === 'true'}
            onChange={() => {
              const next = new URLSearchParams(params);

              if (next.get('inStock') === 'true') {
                next.delete('inStock');
              } else {
                next.set('inStock', 'true');
              }

              update(next);
            }}
          />
          In stock only
        </label>
      </details>
    </div>
  );
}

export function MobileFilterDrawer(
  props: FiltersProps & {
    open: boolean;
    close: () => void;
  },
) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Native modal dialogs provide focus containment and Escape handling.
  useEffect(() => {
    if (props.open && !dialog.current?.open) {
      dialog.current?.showModal();
    }

    if (!props.open && dialog.current?.open) {
      dialog.current.close();
    }
  }, [props.open]);

  return (
    <dialog
      ref={dialog}
      aria-label="Filter gear"
      onClose={props.close}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          props.close();
        }
      }}
      className="filter-dialog rounded-l-2xl bg-canvas text-ink"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-medium">Filters</h2>
        <button
          onClick={props.close}
          aria-label="Close filters"
          className="flex h-11 w-11 items-center justify-center"
        >
          <FiX size={24} />
        </button>
      </div>
      {props.open && <FilterSidebar {...props} />}
      <button className="button-primary mt-8 w-full" onClick={props.close}>
        Show results
      </button>
    </dialog>
  );
}

export function ActiveFilterChips({
  params,
  metadata,
  update,
}: {
  params: URLSearchParams;
  metadata: CategoriesResponse;
  update: (params: URLSearchParams) => void;
}) {
  const [parent] = useAutoAnimate<HTMLDivElement>({ duration: 140 });
  const entries = [...params.entries()]
    .filter(([key]) => key !== 'sort' && key !== 'activity')
    .map(([key, value]) => ({
      key,
      value,
      values: [value],
    }));
  const activityValues = params.getAll('activity');
  for (const option of explorerOptions.activities) {
    if (option.values.some((value) => activityValues.includes(value))) {
      entries.push({
        key: 'activity',
        value: option.label,
        values: option.values,
      });
    }
  }

  function label(key: string, value: string) {
    if (key === 'q') {
      return `Search: ${value}`;
    }

    if (key === 'minPrice') {
      return `From ₹${value}`;
    }

    if (key === 'maxPrice') {
      return `Up to ₹${value}`;
    }

    if (key === 'inStock') {
      return value === 'true' ? 'In stock' : 'Include sold out';
    }

    if (key === 'quick') {
      return value === 'new' ? 'New arrivals' : 'Archive picks';
    }

    if (key === 'color') {
      return metadata.filterOptions.colors.find((color) => color.value === value)?.label ?? value;
    }

    return value.replaceAll('-', ' ');
  }

  return (
    <div ref={parent} className="flex flex-wrap items-center gap-2" aria-label="Applied filters">
      {entries.map(({ key, value, values }) => (
        <button
          key={`${key}:${value}`}
          onClick={() => {
            const next = new URLSearchParams(params);
            values.forEach((item) => next.delete(key, item));
            update(next);
          }}
          className="pill max-w-full border-pine/40 bg-accent-light text-xs"
        >
          <span className="truncate">{label(key, value)}</span>
          <FiX aria-hidden="true" />
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      {entries.length > 0 && (
        <button
          onClick={() => update(new URLSearchParams())}
          className="min-h-10 px-2 text-xs font-semibold underline"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );
}
