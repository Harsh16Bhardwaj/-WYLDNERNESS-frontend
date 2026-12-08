import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiShoppingBag,
  FiStar,
  FiTruck,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchProduct } from '../../redux/slices/products-slice';
import type {
  ProductDetail,
  ProductListResponse,
  ProductSummary,
  ReviewsResponse,
} from '../../features/products/types';
import {
  GearImage,
  ProductCard,
  ProductPrice,
  ProductRating,
} from '../../components/products/ProductCard';
import { apiRequest, toApiError } from '../../lib/api-client';
import { addItem } from '../../redux/slices/cart-slice';
import { createCartItem } from '../../features/cart/cart-item';
import { useCartDrawer } from '../../components/cart/CartDrawer';
import { QuantitySelector } from '../../components/cart/CartItems';
import { collectionImages } from '../../components/shop/ShopControls';
import { PageState } from '../../components/PageState';
import { FieldContours } from '../../components/Illustrations';

const internalNote = /fictional|demo|unverified|assessment|sample/i;
const units: Record<string, string> = {
  mm: 'mm',
  cm: 'cm',
  g: 'g',
  kg: 'kg',
  l: 'L',
  ml: 'ml',
  m2: 'm²',
  '24h': '24h',
  gsm: 'gsm',
  c: '°C',
  lm: 'lm',
  h: 'h',
};

// Catalogue copy carries internal notes about its data; shoppers only see the product text.
function publicText(text: string) {
  return text
    .split(/(?<=[.;])\s+/)
    .filter((sentence) => !internalNote.test(sentence))
    .join(' ');
}

function reviewerName(name: string) {
  const shown = name.replace(/^sample\s+/i, '');
  return shown.charAt(0).toUpperCase() + shown.slice(1);
}

function listOf(values: string[]) {
  const words = values.map((value) => value.replaceAll('-', ' '));

  if (words.length < 2) {
    return words[0] ?? '';
  }

  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

function specLabel(key: string) {
  const parts = key.split('_');
  const unitParts = parts.filter((part, index) => index > 0 && units[part]);
  const label = parts.filter((part) => !unitParts.includes(part)).join(' ');
  const unit = unitParts.map((part) => units[part]).join('/');

  return unit ? `${label} (${unit})` : label;
}

function readable(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(readable).join(', ');
  }

  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, entry]) => `${key.replaceAll('_', ' ')}: ${readable(entry)}`)
      .join('; ');
  }

  if (typeof value === 'number') {
    return value.toLocaleString('en-IN');
  }

  return String(value ?? 'Not specified');
}

function productSubtitle(product: ProductDetail) {
  const lead = product.features[0] ? publicText(product.features[0]) : product.category.name;
  const material = product.materials[0] ? ` in ${product.materials[0].toLowerCase()}` : '';
  const activities = listOf(product.personalization.activities.slice(0, 3));

  return `${lead}${material}${activities ? ` for ${activities}` : ''}`;
}

function productStory(product: ProductDetail) {
  const use = product.personalization;
  const fit = product.fit ? `, with a ${product.fit} ${product.gender} fit` : '';

  return [
    publicText(product.description),
    `Made for ${use.useCase}, it suits ${listOf(use.activities)} in ${listOf(use.conditions)} conditions through ${listOf(use.seasons)}.`,
    `Plan on it for ${listOf(use.tripDuration)} trips${fit}.`,
  ].filter(Boolean);
}

function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card px-5 sm:px-6">
      <h2 className="border-b border-line py-4 font-display text-lg font-medium">{title}</h2>
      <div className="pb-6 pt-5">{children}</div>
    </section>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5 text-pine" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <FiStar key={star} className={star <= rating ? 'fill-pine' : ''} aria-hidden="true" />
      ))}
    </span>
  );
}

export function ProductReviews({ slug }: { slug: string }) {
  const [result, setResult] = useState<ReviewsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError(null);
    apiRequest<ReviewsResponse>(`/products/${encodeURIComponent(slug)}/reviews`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult(data);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setError(toApiError(reason).message);
        }
      });

    return () => controller.abort();
  }, [slug, retry]);

  return (
    <section id="reviews" className="mt-14">
      <h2 className="mb-6 font-display text-2xl font-medium tracking-tight">Customer reviews</h2>
      {error ? (
        <div role="alert" className="card p-5">
          <p>{error}</p>
          <button className="mt-3 underline" onClick={() => setRetry((value) => value + 1)}>
            Retry reviews
          </button>
        </div>
      ) : !result ? (
        <p role="status" className="text-sm text-muted">
          Loading reviews…
        </p>
      ) : !result.reviews.length ? (
        <p className="card p-6 text-sm text-muted">No reviews yet.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="card p-6 lg:sticky lg:top-4">
            <p className="font-display text-5xl font-extrabold">
              {result.summary.average?.toFixed(1)}
              <span className="ml-2 text-lg font-normal text-muted">/ 5</span>
            </p>
            <div className="mt-2">
              <Stars rating={Math.round(result.summary.average ?? 0)} />
            </div>
            <p className="my-4 text-sm text-muted">Based on {result.summary.count} reviews</p>
            <div className="space-y-2.5">
              {[5, 4, 3, 2, 1].map((stars) => (
                <div key={stars} className="flex items-center gap-3 text-xs">
                  <span className="w-6">{stars}★</span>
                  <meter
                    aria-label={`${stars} star reviews`}
                    min={0}
                    max={result.summary.count}
                    value={result.summary.distribution[stars] ?? 0}
                    className="h-2 flex-1"
                  />
                  <span className="w-4 text-right">{result.summary.distribution[stars] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {result.reviews.map((review) => (
              <article key={review.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-light font-display text-sm font-bold text-pine">
                    {reviewerName(review.reviewerName).charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {reviewerName(review.reviewerName)}
                    </p>
                    <time dateTime={review.createdAt} className="text-xs text-muted">
                      {new Date(review.createdAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </time>
                  </div>
                  <Stars rating={review.rating} />
                </div>
                <h3 className="mt-4 font-display font-medium">{review.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{review.comment}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// Same category first, then the rest of the collection, then anything else to fill the row.
export function SimilarProducts({ product }: { product: ProductDetail }) {
  const [items, setItems] = useState<ProductSummary[]>([]);
  const rail = useRef<HTMLDivElement>(null);
  const scroll = (direction: number) =>
    rail.current?.scrollBy({
      left: direction * rail.current.clientWidth,
      behavior: 'smooth',
    });

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<ProductListResponse>('/products', { signal: controller.signal })
      .then((result) => {
        const rank = (item: ProductSummary) => {
          if (item.category.id === product.category.id) {
            return 0;
          }

          if (product.relatedProductIds.includes(item.id)) {
            return 1;
          }

          return item.collectionGroup === product.collectionGroup ? 2 : 3;
        };
        const others = result.items.filter((item) => item.id !== product.id);

        setItems(others.sort((first, second) => rank(first) - rank(second)).slice(0, 8));
      })
      .catch(() => setItems([]));

    return () => controller.abort();
  }, [product]);

  if (!items.length) {
    return null;
  }

  return (
    <section className="mt-16 border-y border-line bg-white py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="label-mono">From the same trail</p>
            <h2 className="mt-2 font-display text-2xl font-medium sm:text-3xl">More like this</h2>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/shop/${product.collectionGroup}/${product.category.slug}`}
              className="quiet-link mr-4 text-xs"
            >
              View all
            </Link>
            {[
              { direction: -1, label: 'Scroll back', Icon: FiChevronLeft },
              { direction: 1, label: 'Scroll forward', Icon: FiChevronRight },
            ].map(({ direction, label, Icon }) => (
              <button
                key={label}
                aria-label={label}
                onClick={() => scroll(direction)}
                className="hidden h-10 w-10 place-items-center rounded-lg border border-control hover:border-ink sm:grid"
              >
                <Icon aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
        <div
          ref={rail}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto [scrollbar-width:none] sm:gap-5 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="w-[calc((100%-1rem)/2)] shrink-0 snap-start sm:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-3.75rem)/4)]"
            >
              <ProductCard product={item} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductExperience({
  product,
  preferredVariant,
  related,
}: {
  product: ProductDetail;
  preferredVariant?: string | null;
  related?: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const { openCart } = useCartDrawer();
  const [quantity, setQuantity] = useState(1);
  // Open on the requested variant, otherwise the first in-stock size of the default colour.
  const defaultVariant =
    product.variants.find((variant) => variant.id === product.defaultVariantId) ??
    product.variants[0]!;
  const initial =
    product.variants.find((variant) => variant.id === preferredVariant) ??
    product.variants.find(
      (variant) =>
        variant.options.color === defaultVariant.options.color && variant.availableStock > 0,
    ) ??
    defaultVariant;
  const [color, setColor] = useState(initial.options.color);
  const [size, setSize] = useState(initial.options.size);
  const [imageIndex, setImageIndex] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const variants = product.variants.filter((variant) => variant.options.color === color);
  const selected = variants.find((variant) => variant.options.size === size);
  const gallery = product.galleryByColor[color] ?? [];
  const image = gallery[imageIndex] ?? gallery[0];
  const colorPrice = product.colors.find((option) => option.color === color)!;
  const care = product.care.filter((line) => !internalNote.test(line));
  const specifications = Object.entries(product.specifications);

  // Cycle through the gallery until the shopper hovers or picks an image themselves.
  useEffect(() => {
    if (galleryPaused || gallery.length < 2) {
      return;
    }

    const timer = setInterval(() => setImageIndex((value) => (value + 1) % gallery.length), 3500);
    return () => clearInterval(timer);
  }, [galleryPaused, gallery.length]);

  function changeColor(value: string) {
    setQuantity(1);
    const next = product.variants.filter((variant) => variant.options.color === value);
    setColor(value);
    setImageIndex(0);

    // Keep the selected size only if it exists in the new colour.
    if (next.some((variant) => variant.options.size === size)) {
      return;
    }

    setSize(next.length === 1 ? next[0]!.options.size : '');
  }

  function addToBag() {
    if (!selected || selected.maxOrderQuantity < 1) {
      return;
    }
    const item = createCartItem(product, selected, quantity);
    dispatch(addItem(item));
    openCart();
  }

  let buttonLabel = 'Add to Bag';
  if (!selected) {
    buttonLabel = 'Choose a size';
  } else if (selected.maxOrderQuantity < 1) {
    buttonLabel = 'Sold out';
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted"
        >
          <Link to="/shop" className="hover:text-ink">
            All gear
          </Link>
          <span>/</span>
          <Link to={`/shop/${product.collectionGroup}`} className="capitalize hover:text-ink">
            {product.collectionGroup}
          </Link>
          <span>/</span>
          <Link
            to={`/shop/${product.collectionGroup}/${product.category.slug}`}
            className="hover:text-ink"
          >
            {product.category.name}
          </Link>
          <span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>
        <section className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
          <div
            className="min-w-0 lg:sticky lg:top-22"
            onMouseEnter={() => setGalleryPaused(true)}
            onMouseLeave={() => setGalleryPaused(false)}
          >
            <div className="relative aspect-square overflow-hidden rounded-lg border border-line bg-accent-light">
              <GearImage
                src={image?.url ?? selected?.primaryImageUrl ?? product.mainImageUrl}
                alt={image?.alt ?? `${product.name} in ${color}`}
                eager
                className="h-full w-full object-contain"
              />
              <span className="absolute left-3 top-3 rounded-sm bg-pine px-2 py-0.5 text-xs font-bold text-white">
                −{product.discountPercent}%
              </span>
              {gallery.length > 1 && (
                <div
                  className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5"
                  aria-hidden="true"
                >
                  {gallery.map((photo, index) => (
                    <span
                      key={photo.id}
                      className={`h-1.5 rounded-full transition-all ${index === imageIndex ? 'w-5 bg-pine' : 'w-1.5 bg-pine/30'}`}
                    />
                  ))}
                </div>
              )}
            </div>
            <div
              className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
              aria-label="Product gallery"
            >
              {gallery.map((photo, index) => (
                <button
                  key={photo.id}
                  onClick={() => {
                    setImageIndex(index);
                    setGalleryPaused(true);
                  }}
                  aria-label={`View ${photo.role} image ${index + 1}`}
                  aria-pressed={index === imageIndex}
                  className={`h-16 w-16 shrink-0 rounded-md border-2 bg-white p-1 ${index === imageIndex ? 'border-pine' : 'border-transparent'}`}
                >
                  <GearImage src={photo.url} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-[0.15em] text-pine uppercase">
              {product.category.name}
              {product.badge === 'New' && (
                <span className="ml-2 rounded-sm bg-pine px-2 py-0.5 text-white">New</span>
              )}
            </p>
            <h1 className="font-display text-3xl font-medium tracking-tight">{product.name}</h1>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink/75 first-letter:uppercase">
              {productSubtitle(product)}
            </p>
            <a
              href="#reviews"
              className="mt-3 inline-flex items-center gap-3 rounded-md border border-line bg-white px-3 py-1.5 text-sm hover:border-pine"
            >
              {product.rating.count ? (
                <>
                  <Stars rating={Math.round(product.rating.average ?? 0)} />
                  <strong className="font-display">{product.rating.average?.toFixed(1)}</strong>
                  <span className="text-muted underline underline-offset-4">
                    {product.rating.count} reviews
                  </span>
                </>
              ) : (
                <ProductRating rating={product.rating} />
              )}
            </a>
            <div className="mt-3 border-y border-line py-3">
              <ProductPrice
                large
                price={selected?.priceMinor ?? colorPrice.startingPriceMinor}
                reference={selected?.compareAtPriceMinor ?? colorPrice.compareAtPriceMinor}
                from={
                  !selected && colorPrice.priceRangeMinor.min !== colorPrice.priceRangeMinor.max
                }
              />
              <p className="mt-1 text-xs text-muted">
                Inclusive of all taxes · Free delivery over ₹5,000
              </p>
            </div>
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-semibold">
                Colour: <span className="font-normal capitalize text-muted">{color}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((option) => (
                  <button
                    type="button"
                    key={option.color}
                    onClick={() => changeColor(option.color)}
                    aria-label={option.colorName}
                    aria-pressed={color === option.color}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${color === option.color ? 'border-pine' : 'border-transparent'}`}
                  >
                    <span
                      className="h-8 w-8 rounded-full border border-ink/20"
                      style={{ backgroundColor: option.colorHex }}
                    />
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-semibold">Size / capacity</legend>
              <div className="flex flex-wrap gap-2">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    onClick={() => {
                      setSize(variant.options.size);
                      setQuantity(1);
                    }}
                    aria-pressed={size === variant.options.size}
                    aria-label={`${variant.options.size}${variant.availableStock === 0 ? ', sold out' : ''}`}
                    className={`pill min-w-12 justify-center ${variant.availableStock === 0 ? 'line-through opacity-60' : ''}`}
                  >
                    {variant.options.size}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {selected && selected.maxOrderQuantity > 0 && (
                <QuantitySelector
                  value={quantity}
                  maximum={selected.maxOrderQuantity}
                  change={setQuantity}
                />
              )}
              <button
                className="button-primary min-h-12 flex-1 px-10 text-base sm:flex-none"
                disabled={!selected || selected.maxOrderQuantity < 1}
                onClick={addToBag}
              >
                <FiShoppingBag aria-hidden="true" />
                {buttonLabel}
              </button>
            </div>
            <div aria-live="polite" className="mt-3 text-sm">
              {selected ? (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    className={`font-semibold ${selected.availableStock ? 'text-deal' : 'text-rust'}`}
                  >
                    {selected.availableStock === 0
                      ? 'Currently sold out'
                      : selected.availability === 'low_stock'
                        ? `Only ${selected.availableStock} available`
                        : 'In stock'}
                  </span>
                  <span className="font-mono text-xs text-muted">SKU: {selected.sku}</span>
                </p>
              ) : (
                <p className="text-muted">Choose a size to see its price, SKU and availability.</p>
              )}
            </div>
            <ul className="mt-5 space-y-1.5 border-t border-line pt-4">
              {product.features
                .map(publicText)
                .filter(Boolean)
                .map((feature) => (
                  <li key={feature} className="flex gap-3 text-sm leading-6">
                    <FiCheck className="mt-1 shrink-0 text-deal" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
            </ul>
            <Link
              to={`/shop/${product.collectionGroup}/${product.category.slug}`}
              className="card group mt-5 flex items-center gap-4 p-3 pr-5 transition hover:border-pine"
            >
              <img
                src={collectionImages[product.collectionGroup] ?? collectionImages['']}
                alt=""
                className="h-14 w-14 shrink-0 rounded-md object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">Explore this category</span>
                <span className="block font-display font-medium group-hover:text-pine">
                  All {product.category.name}
                </span>
              </span>
              <FiArrowRight
                className="text-pine transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>
        <section
          aria-label="Product information"
          className="mt-12 grid items-start gap-4 lg:grid-cols-2"
        >
          <div className="space-y-4">
            <InfoSection title="About this product">
              <div className="space-y-4 text-sm leading-7 text-ink/80">
                {productStory(product).map((paragraph) => (
                  <p key={paragraph} className="first-letter:uppercase">
                    {paragraph}
                  </p>
                ))}
              </div>
            </InfoSection>
            <InfoSection title="Materials & care">
              <h3 className="text-xs font-medium tracking-[0.15em] text-muted uppercase">
                Materials
              </h3>
              <ul className="mt-2 mb-5 space-y-1.5 text-sm">
                {product.materials.map((value) => (
                  <li key={value}>{value}</li>
                ))}
              </ul>
              <h3 className="text-xs font-medium tracking-[0.15em] text-muted uppercase">Care</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(care.length
                  ? care
                  : [
                      'Brush off dirt and dry fully before storing.',
                      'Wash gently with mild soap; avoid bleach and direct heat.',
                    ]
                ).map((value) => (
                  <li key={value}>{value}</li>
                ))}
              </ul>
            </InfoSection>
          </div>
          <div className="space-y-4">
            <InfoSection title="Technical specifications">
              <dl className="divide-y divide-line text-sm">
                {specifications.map(([key, value]) => (
                  <div key={key} className="flex flex-wrap justify-between gap-3 py-2.5">
                    <dt className="text-muted first-letter:uppercase">{specLabel(key)}</dt>
                    <dd className="font-medium">{readable(value)}</dd>
                  </div>
                ))}
                {selected?.weightG ? (
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-muted">Weight</dt>
                    <dd className="font-medium">{selected.weightG} g</dd>
                  </div>
                ) : null}
                {product.fit && (
                  <div className="flex justify-between gap-3 py-2.5">
                    <dt className="text-muted">Fit</dt>
                    <dd className="font-medium capitalize">{product.fit}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-muted">Best for</dt>
                  <dd className="text-right font-medium first-letter:uppercase">
                    {listOf(product.personalization.activities)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-2.5">
                  <dt className="text-muted">Seasons</dt>
                  <dd className="text-right font-medium first-letter:uppercase">
                    {listOf(product.personalization.seasons)}
                  </dd>
                </div>
              </dl>
            </InfoSection>
            <InfoSection title="Delivery & returns">
              <ul className="space-y-4 text-sm">
                {[
                  {
                    Icon: FiTruck,
                    title: `Dispatched in ${product.shipping.dispatchDays.join('–')} days`,
                    text: 'Free delivery over ₹5,000, otherwise a flat ₹99.',
                  },
                  {
                    Icon: FiRefreshCw,
                    title: `${product.shipping.returnDays}-day returns`,
                    text: 'Unused items in original condition.',
                  },
                  {
                    Icon: FiCheck,
                    title: `Cash on delivery · ${product.shipping.warrantyMonths}-month warranty`,
                    text: 'Pay when it arrives. Covered against defects.',
                  },
                ].map(({ Icon, title, text }) => (
                  <li key={title} className="flex gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-light text-pine">
                      <Icon aria-hidden="true" />
                    </span>
                    <span>
                      <strong className="block">{title}</strong>
                      <span className="text-muted">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </InfoSection>
          </div>
        </section>
      </section>
      {related}
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <ProductReviews slug={product.slug} />
      </div>
    </>
  );
}

export function ProductPage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const dispatch = useAppDispatch();
  const { selectedProduct, detailStatus, detailError } = useAppSelector((state) => state.products);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const request = dispatch(fetchProduct(slug));

    return () => request.abort();
  }, [dispatch, slug, retry]);
  useEffect(() => {
    document.title = `${selectedProduct?.slug === slug ? selectedProduct.name : 'Explore Gear'} | WYLDERNESS`;
  }, [selectedProduct, slug]);
  if (detailError) {
    return (
      <PageState
        title="This gear is off the trail."
        message={detailError}
        state="missing"
        action={{ to: '/shop', label: 'Explore all gear' }}
      >
        <button className="mt-3 text-sm underline" onClick={() => setRetry((value) => value + 1)}>
          Retry product
        </button>
      </PageState>
    );
  }

  if (detailStatus !== 'succeeded' || selectedProduct?.slug !== slug) {
    return (
      <section
        aria-label="Loading product"
        aria-busy="true"
        className="mx-auto min-h-[calc(100dvh-4.5rem)] max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="mb-6 h-3 w-64 bg-[#eeeee7]" />
        <div className="grid gap-8 lg:grid-cols-[5fr_6fr] lg:gap-12">
          <div className="flex aspect-square flex-col items-center justify-center gap-3 rounded-lg bg-[#eeeee7]">
            <FieldContours state="loading" className="w-36 opacity-70" />
            <span className="label-mono">Preparing the details</span>
          </div>
          <div aria-hidden="true" className="space-y-4 pt-2 [&>div]:bg-[#e4e6dc]">
            <div className="h-2.5 w-1/4" />
            <div className="h-8 w-3/4" />
            <div className="h-3 w-1/2" />
            <div className="!mt-8 h-9 w-1/3" />
            <div className="h-2.5 w-5/6" />
            <div className="h-2.5 w-4/6" />
            <div className="h-2.5 w-3/4" />
            <div className="!mt-8 flex gap-2 !bg-transparent">
              {[1, 2, 3].map((swatch) => (
                <span key={swatch} className="h-10 w-10 rounded-full bg-[#e4e6dc]" />
              ))}
            </div>
            <div className="!mt-8 h-12 w-2/3 rounded-lg border border-line !bg-transparent" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <ProductExperience
      key={`${selectedProduct.id}:${params.get('variant') ?? ''}`}
      product={selectedProduct}
      preferredVariant={params.get('variant')}
      related={<SimilarProducts product={selectedProduct} />}
    />
  );
}
