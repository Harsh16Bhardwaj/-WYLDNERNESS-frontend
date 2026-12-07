import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiStar } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { fetchProduct } from '../features/products/products-slice';
import type { ProductDetail, ReviewsResponse } from '../features/products/types';
import { GearImage, ProductPrice, ProductRating } from '../components/products/ProductCard';
import { apiRequest, toApiError } from '../lib/api-client';
import { addItem } from '../features/cart/cart-slice';
import { useCartDrawer } from '../components/cart/CartDrawer';
import { QuantitySelector } from '../components/cart/CartItems';

function readable(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(readable).join(', ');
  }

  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, entry]) => `${key.replaceAll('_', ' ')}: ${readable(entry)}`)
      .join('; ');
  }

  return String(value ?? 'Not specified');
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
    <section id="reviews" className="border-t border-line py-10">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold">Field notes / Reviews</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Fictional sample reviews for this demonstration store. These are not genuine customer
          experiences or verified purchases.
        </p>
      </div>
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button className="mt-3 underline" onClick={() => setRetry((value) => value + 1)}>
            Retry reviews
          </button>
        </div>
      ) : !result ? (
        <p role="status" className="text-sm text-muted">
          Loading field notes…
        </p>
      ) : !result.reviews.length ? (
        <p>No reviews yet.</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <p className="font-display text-5xl font-bold">
              {result.summary.average?.toFixed(1)}
              <span className="ml-2 text-lg font-normal text-muted">/ 5</span>
            </p>
            <p className="my-3 text-sm text-muted">{result.summary.count} sample reviews</p>
            <div className="max-w-xs space-y-3">
              {[5, 4, 3, 2, 1].map((stars) => (
                <div key={stars} className="flex items-center gap-3 text-xs">
                  <span className="flex w-7 items-center gap-1">
                    {stars}
                    <FiStar aria-hidden="true" />
                  </span>
                  <meter
                    aria-label={`${stars} star reviews`}
                    min={0}
                    max={result.summary.count}
                    value={result.summary.distribution[stars] ?? 0}
                    className="h-2 flex-1"
                  />
                  <span>{result.summary.distribution[stars] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-6 lg:col-span-2">
            {result.reviews.map((review) => (
              <article key={review.id} className="border-b border-line pb-6">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <span>{review.reviewerName} · Sample review</span>
                  <time dateTime={review.createdAt}>
                    {new Date(review.createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </time>
                </div>
                <p
                  className="my-2 flex gap-1 text-clay"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FiStar
                      key={star}
                      className={star <= review.rating ? 'fill-clay' : ''}
                      aria-hidden="true"
                    />
                  ))}
                </p>
                <h3 className="font-display font-bold">{review.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{review.comment}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function ProductExperience({
  product,
  preferredVariant,
}: {
  product: ProductDetail;
  preferredVariant?: string | null;
}) {
  const dispatch = useAppDispatch();
  const { openCart } = useCartDrawer();
  const [quantity, setQuantity] = useState(1);
  const initial =
    product.variants.find((variant) => variant.id === preferredVariant) ??
    product.variants.find((variant) => variant.id === product.defaultVariantId) ??
    product.variants[0]!;
  const [color, setColor] = useState(initial.options.color);
  const [size, setSize] = useState(initial.options.size);
  const [imageIndex, setImageIndex] = useState(0);
  const variants = product.variants.filter((variant) => variant.options.color === color);
  const selected = variants.find((variant) => variant.options.size === size);
  const gallery = product.galleryByColor[color] ?? [];
  const image = gallery[imageIndex] ?? gallery[0];
  const colorPrice = product.colors.find((option) => option.color === color)!;
  const groups = useAppSelector((state) => state.navigation.groups);
  const related = groups
    .flatMap((group) => group.categories.flatMap((category) => category.products))
    .filter((item) => product.relatedProductIds.includes(item.id));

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
    dispatch(
      addItem({
        productId: product.id,
        variantId: selected.id,
        sku: selected.sku,
        slug: product.slug,
        name: product.name,
        color: selected.options.color,
        size: selected.options.size,
        imageUrl: selected.primaryImageUrl,
        priceMinor: selected.priceMinor,
        compareAtPriceMinor: selected.compareAtPriceMinor,
        quantity,
        maxOrderQuantity: selected.maxOrderQuantity,
      }),
    );
    openCart();
  }

  return (
    <section className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-8 lg:px-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-7 flex flex-wrap items-center gap-2 text-xs text-muted"
      >
        <Link to="/shop">All gear</Link>
        <span>/</span>
        <Link to={`/shop/${product.collectionGroup}`}>{product.collectionGroup.toUpperCase()}</Link>
        <span>/</span>
        <Link to={`/shop/${product.collectionGroup}/${product.category.slug}`}>
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-ink">{product.name}</span>
      </nav>
      <section className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <div className="relative aspect-square bg-accent-light">
            <GearImage
              src={image?.url ?? selected?.primaryImageUrl ?? product.mainImageUrl}
              alt={image?.alt ?? `${product.name} in ${color}`}
              eager
              className="h-full w-full object-contain"
            />
            <span className="absolute left-4 top-4 bg-canvas px-3 py-2 text-xs font-semibold">
              {product.discountPercent}% launch offer
            </span>
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2" aria-label="Product gallery">
            {gallery.map((photo, index) => (
              <button
                key={photo.id}
                onClick={() => setImageIndex(index)}
                aria-label={`View ${photo.role} image ${index + 1}`}
                aria-pressed={index === imageIndex}
                className={`h-20 w-20 shrink-0 border p-1 ${index === imageIndex ? 'border-pine' : 'border-line'}`}
              >
                <GearImage src={photo.url} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        </div>
        <div className="lg:py-3">
          <p className="mb-3 text-sm text-muted">{product.category.name}</p>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {product.name}
          </h1>
          <a href="#reviews" className="mt-4 inline-block">
            <ProductRating rating={product.rating} />
          </a>
          <div className="my-6">
            <ProductPrice
              price={selected?.priceMinor ?? colorPrice.startingPriceMinor}
              reference={selected?.compareAtPriceMinor ?? colorPrice.compareAtPriceMinor}
              from={!selected && colorPrice.priceRangeMinor.min !== colorPrice.priceRangeMinor.max}
            />
            <p className="mt-2 text-xs text-muted">
              Fictional launch offer · Reference price shown
            </p>
          </div>
          <p className="max-w-xl text-base leading-relaxed text-muted">
            {product.shortDescription}
          </p>
          <fieldset className="mt-7">
            <legend className="mb-3 text-sm font-semibold">
              Colour / <span className="font-normal capitalize">{color}</span>
            </legend>
            <div className="flex flex-wrap gap-3">
              {product.colors.map((option) => (
                <button
                  type="button"
                  key={option.color}
                  onClick={() => changeColor(option.color)}
                  aria-label={option.colorName}
                  aria-pressed={color === option.color}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border ${color === option.color ? 'border-ink' : 'border-transparent'}`}
                >
                  <span
                    className="h-8 w-8 rounded-full border border-ink/20"
                    style={{ backgroundColor: option.colorHex }}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm font-semibold">Size / capacity</legend>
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
                  className={`min-h-11 min-w-12 border px-4 py-2 text-sm ${size === variant.options.size ? 'border-pine bg-pine text-white' : 'border-control bg-white'} ${variant.availableStock === 0 ? 'line-through opacity-60' : ''}`}
                >
                  {variant.options.size}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">
              Sold-out options can be viewed. Choose an available variant to add it to your bag.
            </p>
          </fieldset>
          <div className="mt-6 flex flex-wrap gap-3">
            {selected && selected.maxOrderQuantity > 0 && (
              <QuantitySelector
                value={quantity}
                maximum={selected.maxOrderQuantity}
                change={setQuantity}
              />
            )}
            <button
              className="button-primary min-w-44 flex-1"
              disabled={!selected || selected.maxOrderQuantity < 1}
              onClick={addToBag}
            >
              {!selected
                ? 'Choose a size'
                : selected.maxOrderQuantity < 1
                  ? 'Sold out'
                  : 'Add to Bag'}
            </button>
          </div>
          <div aria-live="polite" className="mt-6 border-y border-line py-5">
            {selected ? (
              <>
                <p
                  className={`text-sm font-semibold ${selected.availableStock ? 'text-pine' : 'text-clay'}`}
                >
                  {selected.availableStock === 0
                    ? 'Currently sold out'
                    : selected.availability === 'low_stock'
                      ? `Only ${selected.availableStock} available`
                      : 'In stock'}
                </p>
                <p className="mt-2 break-all font-mono text-xs text-muted">SKU: {selected.sku}</p>
                {selected.weightG !== null && (
                  <p className="mt-2 text-xs text-muted">Catalogue weight: {selected.weightG} g</p>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">
                Choose a size to see its price, SKU and availability.
              </p>
            )}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted">
            {product.personalization.useCase}. Explore the details below before your next
            expedition.
          </p>
          <Link
            to={`/shop/${product.collectionGroup}/${product.category.slug}`}
            className="mt-6 inline-flex items-center gap-2 border-b border-ink pb-1 text-sm font-semibold"
          >
            <FiArrowLeft /> Explore this category
          </Link>
        </div>
      </section>
      <section aria-label="Product information" className="my-10 grid gap-x-12 lg:grid-cols-2">
        <div>
          <details open className="product-information">
            <summary>The considered details</summary>
            <p className="mt-4 text-sm leading-relaxed text-muted">{product.description}</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
              {product.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </details>
          <details className="product-information">
            <summary>Materials & care</summary>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              {[...product.materials, ...product.care].map((value) => (
                <li key={value}>{value}</li>
              ))}
            </ul>
          </details>
        </div>
        <div>
          <details className="product-information">
            <summary>Technical specifications</summary>
            <dl className="mt-4 space-y-3 text-sm">
              {Object.entries(product.specifications).map(([key, value]) => (
                <div
                  key={key}
                  className="flex flex-wrap justify-between gap-3 border-b border-line pb-3"
                >
                  <dt className="capitalize text-muted">{key.replaceAll('_', ' ')}</dt>
                  <dd>{readable(value)}</dd>
                </div>
              ))}
              {product.fit && (
                <div className="flex justify-between">
                  <dt className="text-muted">Fit</dt>
                  <dd>{product.fit}</dd>
                </div>
              )}
            </dl>
            <p className="mt-4 text-xs text-muted">
              Fictional demonstration specifications; not certified performance claims.
            </p>
          </details>
          <details className="product-information">
            <summary>Delivery, returns & where it goes</summary>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Demo policy: dispatch in {product.shipping.dispatchDays.join('–')} days; returns
              within {product.shipping.returnDays} days; warranty {product.shipping.warrantyMonths}{' '}
              months. Orders use simulated delivery tracking; no actual courier or physical
              fulfilment is connected.
            </p>
            <p className="mt-3 text-sm text-muted">
              Conditions: {product.personalization.conditions.join(', ')}.
            </p>
            <p className="mt-3 text-sm text-muted">
              Seasons: {product.personalization.seasons.join(', ')}.
            </p>
            <p className="mt-3 text-sm text-muted">
              Activities: {product.personalization.activities.join(', ')}.
            </p>
          </details>
        </div>
      </section>
      <ProductReviews slug={product.slug} />
      {related.length > 0 && (
        <section className="border-t border-line py-8">
          <h2 className="font-display text-2xl font-bold">More for the journey</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={`/product/${item.slug}`}
                className="border border-control px-5 py-4 text-sm font-semibold"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </section>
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
    document.title = `${selectedProduct?.slug === slug ? selectedProduct.name : 'Explore Gear'} — WYLDERNESS`;
  }, [selectedProduct, slug]);
  if (detailError) {
    return (
      <section className="mx-auto max-w-xl px-6 py-20">
        <h1 className="font-display text-3xl font-bold">This gear is off the trail.</h1>
        <p role="alert" className="my-5">
          {detailError}
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="button-secondary" onClick={() => setRetry((value) => value + 1)}>
            Retry product
          </button>
          <Link to="/shop" className="button-primary">
            Explore all gear
          </Link>
        </div>
      </section>
    );
  }

  if (detailStatus !== 'succeeded' || selectedProduct?.slug !== slug) {
    return (
      <section
        aria-label="Loading product"
        className="mx-auto grid max-w-screen-2xl gap-10 px-6 py-10 lg:grid-cols-2"
      >
        <div className="aspect-square bg-accent-light motion-safe:animate-pulse" />
        <div className="h-60 bg-accent-light motion-safe:animate-pulse" />
      </section>
    );
  }

  return (
    <ProductExperience
      key={`${selectedProduct.id}:${params.get('variant') ?? ''}`}
      product={selectedProduct}
      preferredVariant={params.get('variant')}
    />
  );
}
