import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { explorerOptions } from '../../features/preferences/options';
import { toggleQueryValues } from '../../features/products/shop-query';
import type { CategoriesResponse } from '../../features/products/types';

export function ShopSearch({
  query,
  commit,
}: {
  query: string;
  commit: (value: string, replace?: boolean) => void;
}) {
  const [draft, setDraft] = useState(query);
  const debounced = useDebouncedValue(draft);
  const submitted = useRef(false);

  // Enter and Clear commit immediately, so a pending debounce must not overwrite them.
  useEffect(() => {
    if (!submitted.current && debounced === draft && debounced !== query) {
      commit(debounced, true);
    }
  }, [debounced, draft, query, commit]);
  function submit(event: FormEvent) {
    event.preventDefault();
    submitted.current = true;
    commit(draft);
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className="flex min-h-12 w-full items-center border border-control bg-white sm:w-auto sm:flex-1"
    >
      <FiSearch className="ml-4 shrink-0 text-muted" aria-hidden="true" />
      <label className="sr-only" htmlFor="gear-search">
        Search this catalogue
      </label>
      <input
        id="gear-search"
        value={draft}
        onChange={(event) => {
          submitted.current = false;
          setDraft(event.target.value);
        }}
        maxLength={120}
        placeholder="Search gear, materials, activities or SKU"
        className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none focus-visible:outline-offset-0"
      />
      {draft && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            submitted.current = true;
            setDraft('');
            commit('');
          }}
          className="flex h-11 w-11 items-center justify-center"
        >
          <FiX />
        </button>
      )}
    </form>
  );
}

export function CategoryNavigation({
  metadata,
  group,
  category,
  target,
}: {
  metadata: CategoriesResponse;
  group?: string;
  category?: string;
  target: (path: string) => string;
}) {
  const total = metadata.collectionGroups.reduce((sum, item) => sum + item.productCount, 0);
  const groups = [
    {
      id: '',
      name: 'All Gear',
      productCount: total,
    },
    ...metadata.collectionGroups,
  ];

  return (
    <section aria-label="Explore collections" className="border-b border-line pb-7">
      <div className="flex gap-5 overflow-x-auto pb-2 sm:gap-10">
        {groups.map((item) => (
          <Link
            key={item.id}
            to={target(item.id ? `/shop/${item.id}` : '/shop')}
            aria-current={(group ?? '') === item.id ? 'page' : undefined}
            className="group w-24 shrink-0 text-center sm:w-28"
          >
            <div
              className={`mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-full border-2 p-1 ${(group ?? '') === item.id ? 'border-pine bg-paper' : 'border-transparent bg-accent-light group-hover:border-control'}`}
            >
              {item.id ? (
                <img
                  src={`/brand/explorer/${item.id}.webp`}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <img src="/brand/icon-flat.svg" alt="" className="w-14 brightness-0" />
              )}
            </div>
            <span className="block font-display text-sm font-bold sm:text-base">
              {item.name}
            </span>
            <span className="text-xs text-muted">{item.productCount} pieces</span>
          </Link>
        ))}
      </div>
      {group && (
        <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
          <Link
            to={target(`/shop/${group}`)}
            className={`category-chip ${!category ? 'bg-pine text-white' : 'bg-white'}`}
          >
            All {group}
          </Link>
          {metadata.categories
            .filter((item) => item.collectionGroup === group)
            .map((item) => (
              <Link
                key={item.id}
                to={target(`/shop/${group}/${item.slug}`)}
                aria-current={category === item.slug ? 'page' : undefined}
                className={`category-chip ${category === item.slug ? 'bg-pine text-white' : 'bg-white'}`}
              >
                {item.name} <span className="ml-1 opacity-75">{item.productCount}</span>
              </Link>
            ))}
        </nav>
      )}
    </section>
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
    <div className="space-y-6 text-sm">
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
                placeholder={String(
                  Math.floor(metadata.filterOptions.priceRangeMinor.min / 100),
                )}
                className="mt-1 w-full border border-control bg-white p-2 text-sm text-ink"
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
                placeholder={String(
                  Math.ceil(metadata.filterOptions.priceRangeMinor.max / 100),
                )}
                className="mt-1 w-full border border-control bg-white p-2 text-sm text-ink"
              />
            </label>
          </div>
          <button className="mt-3 border-b border-ink pb-1 text-xs font-semibold">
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
                className={`min-h-10 min-w-10 border px-3 py-2 ${params.getAll('size').includes(size) ? 'border-pine bg-pine text-white' : 'border-control bg-white'}`}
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
                checked={option.values.some((value) =>
                  params.getAll('activity').includes(value),
                )}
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
      className="filter-dialog bg-canvas text-ink"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Refine your gear</h2>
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
      return (
        metadata.filterOptions.colors.find((color) => color.value === value)?.label ?? value
      );
    }

    return value.replaceAll('-', ' ');
  }

  return (
    <div
      ref={parent}
      className="flex flex-wrap items-center gap-2"
      aria-label="Applied filters"
    >
      {entries.map(({ key, value, values }) => (
        <button
          key={`${key}:${value}`}
          onClick={() => {
            const next = new URLSearchParams(params);
            values.forEach((item) => next.delete(key, item));
            update(next);
          }}
          className="flex max-w-full items-center gap-2 border border-control bg-white px-3 py-2 text-xs"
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
