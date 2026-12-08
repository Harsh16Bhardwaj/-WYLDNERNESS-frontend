// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import productsReducer, {
  fetchProduct,
  fetchProducts,
} from '../../../src/redux/slices/products-slice';
import navigationReducer, {
  fetchNavigation,
} from '../../../src/redux/slices/navigation-slice';
import authReducer from '../../../src/redux/slices/auth-slice';
import cartReducer from '../../../src/redux/slices/cart-slice';
import { Navbar } from '../../../src/components/Navbar';
import {
  buildProductQuery,
  cleanShopParams,
  toggleQueryValues,
} from '../../../src/features/products/shop-query';
import {
  getDiscoverOrder,
  reconcileDiscoverOrder,
  sortProducts,
} from '../../../src/features/products/sorting';
import type {
  CategoriesResponse,
  ProductDetail,
  ProductSummary,
} from '../../../src/features/products/types';
import { ShopSearch } from '../../../src/components/shop/ShopControls';
import { ProductCard } from '../../../src/components/products/ProductCard';
import { ProductExperience } from '../../../src/pages/shop/ProductPage';
import { ShopPage } from '../../../src/pages/shop/ShopPage';

vi.mock('@formkit/auto-animate/react', () => ({ useAutoAnimate: () => [() => undefined] }));

vi.mock('@number-flow/react', () => ({
  default: ({ value }: { value: number }) => <span>{value}</span>,
}));

const product: ProductDetail = {
  id: 'test-1',
  slug: 'test-shell',
  name: 'Test Shell',
  category: {
    id: 'cat-1',
    slug: 'outerwear',
    name: 'Shells',
  },
  collectionGroup: 'wear',
  shortDescription: 'A shell for wet trails.',
  badge: 'New',
  startingPriceMinor: 90000,
  compareAtPriceMinor: 100000,
  discountPercent: 10,
  priceRangeMinor: {
    min: 90000,
    max: 108000,
  },
  rating: {
    average: 4,
    count: 1,
    includesDemoReviews: true,
  },
  defaultColor: 'pine',
  mainImageUrl: '/pine.jpg',
  matchingVariantIds: ['v-1', 'v-2'],
  availability: 'in_stock',
  colors: [
    {
      color: 'pine',
      colorName: 'Pine',
      colorHex: '#34483E',
      primaryImageUrl: '/pine.jpg',
      hoverImageUrl: '/pine-back.jpg',
      startingPriceMinor: 90000,
      compareAtPriceMinor: 100000,
      available: true,
      availability: 'in_stock',
      defaultVariantId: 'v-1',
      priceRangeMinor: {
        min: 90000,
        max: 90000,
      },
    },
    {
      color: 'clay',
      colorName: 'Clay',
      colorHex: '#A67356',
      primaryImageUrl: '/clay.jpg',
      hoverImageUrl: null,
      startingPriceMinor: 108000,
      compareAtPriceMinor: 120000,
      available: false,
      availability: 'out_of_stock',
      defaultVariantId: 'v-2',
      priceRangeMinor: {
        min: 108000,
        max: 108000,
      },
    },
  ],
  description: 'A demonstration shell.',
  features: ['Water-resistant demo'],
  materials: ['Nylon'],
  specifications: { weight_g: 400 },
  specificationStatus: 'demo',
  care: ['Demo care'],
  gender: 'unisex',
  fit: null,
  sizeGuideId: null,
  defaultVariantId: 'v-1',
  variants: [
    {
      id: 'v-1',
      sku: 'WYLD-01-PIN-M',
      options: {
        color: 'pine',
        size: 'M',
      },
      colorHex: '#34483E',
      priceMinor: 90000,
      compareAtPriceMinor: 100000,
      availableStock: 8,
      maxOrderQuantity: 5,
      availability: 'in_stock',
      weightG: 400,
      primaryImageUrl: '/pine.jpg',
    },
    {
      id: 'v-2',
      sku: 'WYLD-01-CLA-L',
      options: {
        color: 'clay',
        size: 'L',
      },
      colorHex: '#A67356',
      priceMinor: 108000,
      compareAtPriceMinor: 120000,
      availableStock: 0,
      maxOrderQuantity: 0,
      availability: 'out_of_stock',
      weightG: 400,
      primaryImageUrl: '/clay.jpg',
    },
  ],
  galleryByColor: {
    pine: [
      {
        id: 'a-1',
        url: '/pine.jpg',
        alt: 'Pine shell front',
        role: 'front',
        color: 'pine',
        sortOrder: 0,
      },
    ],
    clay: [
      {
        id: 'a-2',
        url: '/clay.jpg',
        alt: 'Clay shell front',
        role: 'front',
        color: 'clay',
        sortOrder: 0,
      },
    ],
  },
  personalization: {
    activities: ['hiking'],
    seasons: ['autumn'],
    conditions: ['rain'],
    tripDuration: ['day'],
    carryStyle: 'worn',
    useCase: 'wet trails',
  },
  shipping: {
    dispatchDays: [2, 4],
    returnDays: 14,
    warrantyMonths: 12,
    policyStatus: 'demo',
  },
  relatedProductIds: [],
};
const metadata: CategoriesResponse = {
  categories: [
    {
      ...product.category,
      collectionGroup: 'wear',
      productCount: 1,
      sizes: ['M', 'L'],
    },
  ],
  collectionGroups: [
    {
      id: 'wear',
      name: 'WEAR',
      productCount: 1,
    },
  ],
  filterOptions: {
    colors: [
      {
        value: 'pine',
        label: 'Pine',
        hex: '#34483E',
      },
    ],
    activities: ['hiking'],
    priceRangeMinor: {
      min: 90000,
      max: 108000,
    },
  },
};
const reviews = {
  reviews: [],
  summary: {
    average: null,
    count: 0,
    includesDemoReviews: false,
    distribution: {},
  },
};

function response(data: unknown) {
  return new Response(JSON.stringify({ data }), { status: 200 });
}

beforeEach(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  sessionStorage.clear();
});

describe('URL and sorting rules', () => {
  it('cleans obsolete values, contextual sizes, booleans and invalid price ranges', () => {
    const clean = cleanShopParams(
      new URLSearchParams(
        'q=rain&color=bad&color=pine&size=M&activity=imaginary&inStock=false&sort=price-asc&minPrice=100&maxPrice=50&extra=x',
      ),
      metadata,
    );
    expect(clean.toString()).toBe('q=rain&color=pine&inStock=false&sort=price-asc');
    expect(
      cleanShopParams(new URLSearchParams('size=M&size=999'), metadata, 'outerwear').getAll(
        'size',
      ),
    ).toEqual(['M']);
  });
  it('excludes sorting from the API query and preserves other repeated values', () => {
    const params = new URLSearchParams('color=pine&size=M&size=L&sort=rating-desc');
    expect(buildProductQuery(params, 'wear', 'outerwear')).toBe(
      'category=outerwear&collectionGroup=wear&color=pine&size=M&size=L',
    );
    expect(toggleQueryValues(params, 'size', ['M']).getAll('size')).toEqual(['L']);
    expect(params.getAll('size')).toEqual(['M', 'L']);
  });
  it('persists Discover ordering, reconciles changed IDs and never mutates result arrays', () => {
    const first = getDiscoverOrder(['a', 'b', 'c']);
    expect(getDiscoverOrder(['a', 'b', 'c'])).toEqual(first);
    expect(reconcileDiscoverOrder(['b', 'c', 'd'], ['a', 'c', 'b'])).toEqual(['c', 'b', 'd']);
    const other: ProductSummary = {
      ...product,
      id: 'test-2',
      startingPriceMinor: 100,
    };
    const original = [product, other];
    expect(sortProducts(original, 'price-asc', []).map((item) => item.id)).toEqual([
      'test-2',
      'test-1',
    ]);
    expect(original.map((item) => item.id)).toEqual(['test-1', 'test-2']);
    expect(
      sortProducts(original, 'discover', ['test-2', 'test-1']).map((item) => item.id),
    ).toEqual(['test-2', 'test-1']);
  });
  it('puts unrated products below rated products and uses stable ID ties', () => {
    const unrated = {
      ...product,
      id: 'a',
      rating: {
        average: null,
        count: 0,
        includesDemoReviews: false,
      },
    };
    expect(sortProducts([unrated, product], 'rating-desc', [])[0]?.id).toBe(product.id);
    expect(
      sortProducts(
        [
          {
            ...product,
            id: 'b',
          },
          {
            ...product,
            id: 'a',
          },
        ],
        'price-asc',
        [],
      )[0]?.id,
    ).toBe('a');
  });
});

describe('request lifecycle', () => {
  it('ignores obsolete listing successes and failures', () => {
    let state = productsReducer(undefined, fetchProducts.pending('old', ''));
    state = productsReducer(state, fetchProducts.pending('new', 'q=rain'));
    state = productsReducer(
      state,
      fetchProducts.fulfilled(
        {
          items: [],
          totalItems: 0,
        },
        'old',
        '',
      ),
    );
    expect(state.listStatus).toBe('loading');
    state = productsReducer(state, fetchProducts.rejected(new Error('offline'), 'old', ''));
    expect(state.listError).toBeNull();
    state = productsReducer(
      state,
      fetchProducts.fulfilled(
        {
          items: [product],
          totalItems: 1,
        },
        'new',
        'q=rain',
      ),
    );
    expect(state.items[0]?.id).toBe(product.id);
  });
  it('ignores obsolete product detail responses and silent cancellations', () => {
    let state = productsReducer(undefined, fetchProduct.pending('old', 'old'));
    state = productsReducer(state, fetchProduct.pending('new', 'new'));
    state = productsReducer(state, fetchProduct.fulfilled(product, 'old', 'old'));
    expect(state.selectedProduct).toBeNull();
    state = productsReducer(
      state,
      fetchProduct.rejected(
        {
          name: 'AbortError',
          message: 'Aborted',
        },
        'new',
        'new',
      ),
    );
    expect(state.detailError).toBeNull();
    expect(state.detailStatus).toBe('idle');
  });
});

describe('debounced search', () => {
  it('commits after 300ms and clears pending text immediately', async () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    render(<ShopSearch query="" commit={commit} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'merino' } });
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(commit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(commit).toHaveBeenCalledExactlyOnceWith('');
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it('submits Enter immediately and neutralizes the old timer on history restoration', async () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    const view = render(<ShopSearch key="first" query="" commit={commit} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'rain' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(commit).toHaveBeenCalledExactlyOnceWith('rain');
    view.rerender(<ShopSearch key="back" query="merino" commit={commit} />);
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('merino');
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it('commits only the latest draft after a typing pause', async () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    render(<ShopSearch query="" commit={commit} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'rai' } });
    await act(() => vi.advanceTimersByTimeAsync(200));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'rain' } });
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(commit).toHaveBeenCalledExactlyOnceWith('rain', true);
  });
});

it('changes card imagery, price and destination without navigating on a swatch', async () => {
  const store = configureStore({ reducer: { cart: cartReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>
    </Provider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Test Shell: Clay' }));
  expect(screen.getByAltText('Test Shell in Clay').getAttribute('src')).toBe('/clay.jpg');
  expect(screen.getByRole('link', { name: 'Test Shell' }).getAttribute('href')).toBe(
    '/product/test-shell?variant=v-2',
  );
  expect(screen.getByText('Sold out')).toBeTruthy();
  expect(screen.getByText('₹1,080')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Add Test Shell to bag' })).toHaveProperty('disabled', true);
});

describe('product card quick add', () => {
  function renderCard(summary: ProductSummary = product) {
    const store = configureStore({ reducer: { cart: cartReducer } });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ProductCard product={summary} />
        </MemoryRouter>
      </Provider>,
    );
    return store;
  }

  it('adds the live single available variant and stops at its quantity limit', async () => {
    const detail = { ...product, variants: product.variants.map((variant) => ({ ...variant, maxOrderQuantity: 1 })) };
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => response(detail));
    const store = renderCard();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    await screen.findByText(/Added pine/);
    expect(fetch.mock.calls[0]?.[0]).toBe('/api/v1/products/test-shell');
    expect(store.getState().cart.items[0]).toMatchObject({ variantId: 'v-1', quantity: 1, priceMinor: 90000 });
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    await screen.findByRole('alert');
    expect(store.getState().cart.items[0]?.quantity).toBe(1);
  });

  it('lets the shopper choose size on the card and adds that SKU at its live price', async () => {
    const extra = { ...product.variants[0]!, id: 'v-large', options: { color: 'pine', size: 'L' }, priceMinor: 95000 };
    const detail = { ...product, variants: [...product.variants, extra] };
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => response(detail));
    const store = renderCard({ ...product, matchingVariantIds: [...product.matchingVariantIds, extra.id] });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    const size = await screen.findByRole('combobox', { name: 'Size for Test Shell' });
    expect(store.getState().cart.items).toHaveLength(0);
    await user.selectOptions(size, 'v-large');
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    await screen.findByText('Added pine / L to your bag.');
    expect(store.getState().cart.items[0]).toMatchObject({ variantId: 'v-large', priceMinor: 95000 });
  });

  it('does not add a stale size after it sells out and offers the remaining sizes', async () => {
    const extra = { ...product.variants[0]!, id: 'v-large', options: { color: 'pine', size: 'L' } };
    const detail = { ...product, variants: [...product.variants, extra] };
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(detail));
    const store = renderCard({ ...product, matchingVariantIds: [...product.matchingVariantIds, extra.id] });
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    await user.selectOptions(await screen.findByRole('combobox'), extra.id);
    fetch.mockResolvedValue(response(product));
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'That size is no longer available. Choose another size.');
    expect(store.getState().cart.items).toHaveLength(0);
  });

  it('shows a retryable error without changing the bag when the API fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    const store = renderCard();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'We could not reach the server. Please try again.');
    expect(store.getState().cart.items).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Add Test Shell to bag' })).toHaveProperty('disabled', false);
  });

  it('keeps quick add within the matching variants of a filtered card', async () => {
    const extra = { ...product.variants[0]!, id: 'v-large', options: { color: 'pine', size: 'L' } };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response({ ...product, variants: [...product.variants, extra] }));
    const store = renderCard({ ...product, matchingVariantIds: [extra.id] });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Add Test Shell to bag' }));
    await screen.findByText('Added pine / L to your bag.');
    expect(store.getState().cart.items[0]?.variantId).toBe(extra.id);
  });

  it('disables quick add while fetching to prevent repeated pending additions', async () => {
    let finish!: (result: Response) => void;
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; }));
    const store = renderCard();
    const user = userEvent.setup();
    const button = screen.getByRole('button', { name: 'Add Test Shell to bag' });
    await user.click(button);
    expect(button).toHaveProperty('disabled', true);
    await user.click(button);
    expect(fetch).toHaveBeenCalledTimes(1);
    await act(async () => finish(response(product)));
    expect(store.getState().cart.items[0]?.quantity).toBe(1);
  });
});

it('updates the selected SKU, gallery, stock and price when colour changes', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(reviews));
  const store = configureStore({ reducer: { navigation: navigationReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ProductExperience product={product} />
      </MemoryRouter>
    </Provider>,
  );
  expect(screen.getByText('SKU: WYLD-01-PIN-M')).toBeTruthy();
  await userEvent.setup().click(screen.getByRole('button', { name: 'Clay' }));
  expect(screen.getByText('SKU: WYLD-01-CLA-L')).toBeTruthy();
  expect(screen.getByText('Currently sold out')).toBeTruthy();
  expect(screen.getByAltText('Clay shell front').getAttribute('src')).toBe('/clay.jpg');
  expect(screen.getByText('₹1,080')).toBeTruthy();
  await screen.findByText('No reviews yet.');
});

it('restores URL state through history and changes sort without another catalogue request', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
    String(input).includes('/categories')
      ? response(metadata)
      : response({
          items: [product],
          totalItems: 1,
        }),
  );
  const store = configureStore({
    reducer: {
      products: productsReducer,
      navigation: navigationReducer,
      cart: cartReducer,
    },
  });
  function HistoryTools() {
    const location = useLocation();
    const navigate = useNavigate();

    return (
      <>
        <output aria-label="Current URL">
          {location.pathname}
          {location.search}
        </output>
        <button onClick={() => navigate(-1)}>Go back</button>
      </>
    );
  }
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/shop/wear/outerwear']}>
        <HistoryTools />
        <Routes>
          <Route path="/shop/:group/:category" element={<ShopPage />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByRole('heading', { name: 'Test Shell' });
  const calls = fetch.mock.calls.length;
  fireEvent.change(screen.getByRole('combobox', { name: 'Sort products' }), {
    target: { value: 'price-asc' },
  });
  await waitFor(() =>
    expect(screen.getByLabelText('Current URL').textContent).toContain('sort=price-asc'),
  );
  expect(fetch.mock.calls.length).toBe(calls);
  fireEvent.click(screen.getByRole('button', { name: 'New arrivals' }));
  await waitFor(() => expect(fetch.mock.calls.length).toBeGreaterThan(calls));
  expect(screen.getByLabelText('Current URL').textContent).toContain('quick=new');
  fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Current URL').textContent).not.toContain('quick='),
  );
  expect(screen.getByLabelText('Current URL').textContent).toContain('sort=price-asc');
});

it('loads navigation once and supports hover, Escape, outside click and route closure', async () => {
  const nav = {
    groups: [
      {
        id: 'wear',
        name: 'WEAR',
        categories: [
          {
            ...product.category,
            products: [
              {
                id: product.id,
                slug: product.slug,
                name: product.name,
                startingPriceMinor: product.startingPriceMinor,
              },
            ],
          },
        ],
      },
    ],
  };
  const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(nav));
  const store = configureStore({
    reducer: {
      navigation: navigationReducer,
      auth: authReducer,
      cart: cartReducer,
    },
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </Provider>,
  );
  await waitFor(() => expect(store.getState().navigation.status).toBe('succeeded'));
  const shop = screen.getByRole('link', { name: 'Shop Gear' });
  fireEvent.mouseEnter(shop.parentElement!);
  await screen.findByRole('link', { name: 'Shop Shells' });
  expect(shop.getAttribute('aria-expanded')).toBe('true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(shop.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(screen.getByRole('button', { name: 'Open Shop Gear menu' }));
  fireEvent.pointerDown(document.body);
  expect(shop.getAttribute('aria-expanded')).toBe('false');
  fireEvent.mouseEnter(shop.parentElement!);
  fireEvent.click(screen.getByRole('link', { name: /Test Shell/ }));
  await waitFor(() => expect(shop.getAttribute('aria-expanded')).toBe('false'));
  await store.dispatch(fetchNavigation());
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('clears an incompatible selected size after changing colour', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(reviews));
  const alternate = {
    ...product.variants[1]!,
    id: 'v-3',
    options: {
      color: 'clay',
      size: 'XL',
    },
  };
  const detail = {
    ...product,
    variants: [...product.variants, alternate],
  };
  const store = configureStore({ reducer: { navigation: navigationReducer } });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ProductExperience product={detail} />
      </MemoryRouter>
    </Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Clay' }));
  expect(
    screen.getByText('Choose a size to see its price, SKU and availability.'),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'XL, sold out' }));
  expect(screen.getByText('SKU: WYLD-01-CLA-L')).toBeTruthy();
  await screen.findByText('No reviews yet.');
});
