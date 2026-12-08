import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import NumberFlow from '@number-flow/react';
import { FiChevronDown, FiSliders } from 'react-icons/fi';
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
import { OfferBanner } from '../../components/shop/OfferBanner';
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
  const [showFilters, setShowFilters] = useState(true);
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
    products.categories.some((item) => item.slug === category && item.collectionGroup === group);
  const clean = ready ? cleanShopParams(params, metadata, category).toString() : '';
  const apiKey = buildProductQuery(new URLSearchParams(clean), group, category);
  const currentCategory = products.categories.find((item) => item.slug === category);
  const searchTerm = params.get('q');
  const groupName = products.collectionGroups.find((item) => item.id === group)?.name;
  let title =
    currentCategory?.name ??
    (groupName ? `${groupName.charAt(0)}${groupName.slice(1).toLowerCase()}` : 'All gear');

  if (searchTerm) {
    title = `Results for “${searchTerm}”`;
  }
  const allIds = groups
    .flatMap((item) => item.categories.flatMap((cat) => cat.products.map((product) => product.id)))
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
    document.title = `${currentCategory?.name ?? group?.toUpperCase() ?? 'Shop Gear'} | WYLDERNESS`;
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
  const search = useCallback(
    (value: string, replace = false) => {
      const next = new URLSearchParams(params);

      if (value.trim()) {
        next.set('q', value.trim());
      } else {
        next.delete('q');
      }

      if (next.toString() !== params.toString()) {
        setParams(next, { replace });
      }
    },
    [params, setParams],
  );
  const newOnly = params.get('quick') === 'new';
  const showNew = (value: boolean) => {
    const next = new URLSearchParams(params);

    if (value) {
      next.set('quick', 'new');
    } else {
      next.delete('quick');
    }

    update(next);
  };
  // Desktop keeps the sidebar and can fold it away; smaller screens use the drawer.
  const toggleFilters = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setShowFilters((value) => !value);
    } else {
      setDrawer(true);
    }
  };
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
        state="missing"
        action={{ to: '/shop', label: 'Explore all gear' }}
      />
    );
  }

  return (
    <section className="shop-shell">
      <OfferBanner />
      {ready ? (
        <CategoryNavigation metadata={metadata} category={category} target={target} />
      ) : (
        <div
          className="mb-8 h-48 rounded-lg bg-[#eeeee7] motion-safe:animate-pulse"
          aria-label="Loading categories"
        />
      )}
      {products.categoriesError && (
        <div role="alert" className="card my-5 border-clay p-4">
          {products.categoriesError}{' '}
          <button className="underline" onClick={() => void dispatch(fetchCategories())}>
            Retry categories
          </button>
        </div>
      )}
      <section
        aria-label="Shopping tools"
        className="mb-5 flex flex-wrap items-center gap-3 border-y border-line py-3"
      >
        <button
          onClick={toggleFilters}
          aria-pressed={showFilters}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-control bg-white px-4 text-sm font-medium hover:border-ink"
        >
          <FiSliders aria-hidden="true" /> Filters
        </button>
        <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
          <ShopSearch query={params.get('q') ?? ''} commit={search} />
        </div>
        <div className="flex rounded-lg border border-control bg-white p-1 text-sm">
          {[
            { label: 'All', value: false },
            { label: 'New arrivals', value: true },
          ].map((option) => (
            <button
              key={option.label}
              aria-pressed={newOnly === option.value}
              onClick={() => showNew(option.value)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${newOnly === option.value ? 'bg-pine text-white' : 'text-muted hover:text-ink'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <label className="relative ml-auto flex min-h-11 items-center rounded-lg border border-control bg-white text-sm hover:border-ink sm:ml-0">
          <span className="pointer-events-none absolute left-4 text-muted">Sort</span>
          <select
            aria-label="Sort products"
            value={params.get('sort') ?? 'discover'}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              next.set('sort', event.target.value);
              update(next);
            }}
            className="min-h-11 cursor-pointer appearance-none bg-transparent py-2 pl-14 pr-10 font-medium text-ink outline-none"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FiChevronDown
            className="pointer-events-none absolute right-4 text-muted"
            aria-hidden="true"
          />
        </label>
      </section>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="font-display text-xl font-medium tracking-tight sm:text-2xl">{title}</h1>
        <p role="status" className="text-sm text-muted">
          <NumberFlow value={products.totalItems} /> {products.totalItems === 1 ? 'item' : 'items'}
          {products.listStatus === 'loading' && <span> · Updating…</span>}
        </p>
        {ready && <ActiveFilterChips params={params} metadata={metadata} update={update} />}
      </div>
      <div className={`grid gap-7 ${showFilters ? 'lg:grid-cols-[240px_minmax(0,1fr)]' : ''}`}>
        <aside
          aria-label="Product filters"
          className={`card hidden self-start p-5 lg:sticky lg:top-24 ${showFilters ? 'lg:block' : ''}`}
        >
          <h2 className="mb-4 font-display text-lg font-medium">Filters</h2>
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
            <div role="alert" className="card mb-6 border-clay p-5">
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
            <PageState
              compact
              state="missing"
              title="A different trail, perhaps."
              message="No gear matches these choices. Try fewer filters or a different search."
              action={null}
            >
              <button
                className="button-secondary"
                onClick={() => {
                  update(new URLSearchParams());
                  if (!params.size) {
                    navigate('/shop');
                  }
                }}
              >
                Clear Filters
              </button>
            </PageState>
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
    </section>
  );
}
