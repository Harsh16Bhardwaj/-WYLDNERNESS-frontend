import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { FiSliders } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchCategories, fetchProducts } from '../../redux/slices/products-slice';
import { buildProductQuery, cleanShopParams } from '../../features/products/shop-query';
import { getDiscoverOrder, sortOptions, sortProducts } from '../../features/products/sorting';
import { ProductGrid, ProductSkeletons } from '../../components/products/ProductCard';
import {
  ActiveFilterChips,
  CategoryNavigation,
  FilterSidebar,
  MobileFilterDrawer,
  ShopSearch,
} from '../../components/shop/ShopControls';
import { PageState } from '../../components/PageState';

export function ShopPage() {
  const { group, category } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const products = useAppSelector((state) => state.products);
  const groups = useAppSelector((state) => state.navigation.groups);
  const [drawer, setDrawer] = useState(false);
  const [discoverOrder, setDiscoverOrder] = useState<string[]>([]);
  const [retry, setRetry] = useState(0);
  const metadata = useMemo(
    () => ({
      categories: products.categories,
      collectionGroups: products.collectionGroups,
      filterOptions: products.filterOptions!,
    }),
    [products.categories, products.collectionGroups, products.filterOptions],
  );
  const ready = products.categoriesStatus === 'succeeded';
  const validGroup = !group || products.collectionGroups.some((item) => item.id === group);
  const validCategory =
    !category ||
    products.categories.some(
      (item) => item.slug === category && item.collectionGroup === group,
    );
  const clean = ready ? cleanShopParams(params, metadata, category).toString() : '';
  const apiKey = buildProductQuery(new URLSearchParams(clean), group, category);
  const currentCategory = products.categories.find((item) => item.slug === category);
  const title =
    currentCategory?.name ??
    (group ? `${group.toUpperCase()} / Gear for outside` : 'Find your next outside.');
  const allIds = groups
    .flatMap((item) =>
      item.categories.flatMap((cat) => cat.products.map((product) => product.id)),
    )
    .join(',');

  useEffect(() => {
    void dispatch(fetchCategories());
  }, [dispatch]);
  useEffect(() => {
    if (allIds) {
      setDiscoverOrder(getDiscoverOrder(allIds.split(',')));
    }
  }, [allIds]);
  useEffect(() => {
    document.title = `${currentCategory?.name ?? group?.toUpperCase() ?? 'Shop Gear'} — WYLDERNESS`;
  }, [currentCategory?.name, group]);
  useEffect(() => {
    if (ready && clean !== params.toString()) {
      setParams(new URLSearchParams(clean), { replace: true });
    }
  }, [clean, params, ready, setParams]);
  useEffect(() => {
    if (!ready || !validGroup || !validCategory) {
      return;
    }

    const request = dispatch(fetchProducts(apiKey));

    return () => request.abort();
  }, [dispatch, ready, validGroup, validCategory, apiKey, retry]);
  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  const update = useCallback(
    (next: URLSearchParams) => {
      setParams(next);
    },
    [setParams],
  );
  const commitSearch = useCallback(
    (value: string, replace = false) => {
      const next = new URLSearchParams(params);

      if (value.trim()) {
        next.set('q', value.trim());
      } else {
        next.delete('q');
      }

      setParams(next, { replace });
    },
    [params, setParams],
  );
  const target = (path: string) => {
    const next = new URLSearchParams(params);
    const [, , nextGroup, nextCategory] = path.split('/');
    const allowedSizes =
      products.categories.find(
        (item) => item.collectionGroup === nextGroup && item.slug === nextCategory,
      )?.sizes ?? [];
    next.getAll('size').forEach((size) => {
      if (!allowedSizes.includes(size)) {
        next.delete('size', size);
      }
    });

    return `${path}${next.size ? `?${next}` : ''}`;
  };
  const sorted = useMemo(
    () => sortProducts(products.items, params.get('sort') ?? 'discover', discoverOrder),
    [products.items, params, discoverOrder],
  );

  if (ready && (!validGroup || !validCategory)) {
    return (
      <PageState
        title="This trail isn't on the map."
        message="That collection or category doesn't exist. Explore all gear to find your way."
      />
    );
  }

  return (
    <section className="shop-shell">
      <header className="mb-7">
        <p className="mb-2 font-mono text-xs text-muted">Wilderness, considered.</p>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">
          Considered equipment. Open-ended possibilities.
        </p>
      </header>
      {ready ? (
        <CategoryNavigation
          metadata={metadata}
          group={group}
          category={category}
          target={target}
        />
      ) : (
        <div className="h-40 bg-accent-light" aria-label="Loading collections" />
      )}
      {products.categoriesError && (
        <div role="alert" className="my-5 border border-clay p-4">
          {products.categoriesError}{' '}
          <button className="underline" onClick={() => void dispatch(fetchCategories())}>
            Retry categories
          </button>
        </div>
      )}
      <section aria-label="Shopping tools" className="space-y-5 py-6">
        <div className="flex flex-wrap gap-3">
          {/* Navigation remounts the draft, cancelling timers for obsolete URL state. */}
          <ShopSearch key={location.key} query={params.get('q') ?? ''} commit={commitSearch} />
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only">Sort by</span>
            <select
              aria-label="Sort products"
              value={params.get('sort') ?? 'discover'}
              onChange={(event) => {
                const next = new URLSearchParams(params);
                next.set('sort', event.target.value);
                update(next);
              }}
              className="min-h-12 max-w-full border border-control bg-white px-3 font-medium"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            {
              label: 'All Products',
              value: '',
            },
            {
              label: 'New Arrivals',
              value: 'new',
            },
            {
              label: 'Archive Picks',
              value: 'archive',
            },
            {
              label: 'In Stock',
              value: 'stock',
            },
          ].map((option) => {
            const selected =
              option.value === 'stock'
                ? params.get('inStock') === 'true'
                : (params.get('quick') ?? '') === option.value;

            return (
              <button
                key={option.label}
                aria-pressed={selected}
                className={`category-chip ${selected ? 'border-pine bg-pine text-white' : 'bg-white'}`}
                onClick={() => {
                  const next = new URLSearchParams(params);

                  if (option.value === 'stock') {
                    if (selected) {
                      next.delete('inStock');
                    } else {
                      next.set('inStock', 'true');
                    }
                  } else if (option.value) {
                    next.set('quick', option.value);
                  } else {
                    next.delete('quick');
                  }

                  update(next);
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {ready && <ActiveFilterChips params={params} metadata={metadata} update={update} />}
      </section>
      <div className="mb-6 flex items-center justify-between border-t border-line pt-5">
        <p role="status" className="text-sm">
          <NumberFlow value={products.totalItems} /> pieces
          {products.listStatus === 'loading' && (
            <span className="ml-2 text-muted"> · Updating…</span>
          )}
        </p>
        <button
          onClick={() => setDrawer(true)}
          className="flex min-h-11 items-center gap-2 border border-control px-4 text-sm lg:hidden"
        >
          <FiSliders /> Filters
        </button>
      </div>
      <div className="shop-catalogue">
        <aside aria-label="Product filters" className="hidden lg:block">
          {ready && (
            <FilterSidebar
              metadata={metadata}
              category={category}
              params={params}
              update={update}
            />
          )}
        </aside>
        <section aria-label="Product results" className="min-w-0">
          {products.listError && (
            <div role="alert" className="mb-6 border border-clay p-5">
              <p>{products.listError}</p>
              <button
                onClick={() => setRetry((value) => value + 1)}
                className="mt-2 font-semibold underline"
              >
                Retry products
              </button>
            </div>
          )}
          {!ready || (products.listStatus === 'loading' && !products.items.length) ? (
            <ProductSkeletons />
          ) : sorted.length ? (
            <ProductGrid products={sorted} loading={products.listStatus === 'loading'} />
          ) : products.listStatus === 'succeeded' ? (
            <div className="border border-line px-6 py-16 text-center">
              <h2 className="font-display text-2xl font-bold">A different trail, perhaps.</h2>
              <p className="mt-3 text-sm text-muted">
                No gear matches these choices. Try fewer filters or a different search.
              </p>
              <button
                className="button-secondary mt-6"
                onClick={() => {
                  update(new URLSearchParams());
                  if (!params.size) {
                    navigate('/shop');
                  }
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : null}
        </section>
      </div>
      {ready && (
        <MobileFilterDrawer
          open={drawer}
          close={() => setDrawer(false)}
          metadata={metadata}
          category={category}
          params={params}
          update={update}
        />
      )}
      <p className="mt-12 border-t border-line pt-5 text-xs leading-relaxed text-muted">
        Fictional assessment store. Launch offers use catalogue reference prices. All ratings
        shown here come from clearly labelled sample reviews.
      </p>
    </section>
  );
}
