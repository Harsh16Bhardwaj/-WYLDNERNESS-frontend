import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiStar } from 'react-icons/fi';
import type { ProductSummary, RatingSummary } from '../../features/products/types';
import { formatMoney } from '../../lib/currency';

export function GearImage({
  src,
  alt,
  className = '',
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  return failed ? (
    <div
      role="img"
      aria-label={`${alt} — image unavailable`}
      className={`flex flex-col items-center justify-center gap-3 bg-accent-light text-muted ${className}`}
    >
      <img src="/brand/icon-flat.svg" alt="" className="h-10 w-12 brightness-0 opacity-50" />
      <span className="text-xs">WYLDERNESS</span>
    </div>
  ) : (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}

export function ProductPrice({
  price,
  reference,
  from = false,
}: {
  price: number;
  reference: number;
  from?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display">
      <span className="text-xl font-bold text-pine sm:text-2xl">
        {from && <span className="mr-1 text-xs font-medium">From</span>}
        {formatMoney(price)}
      </span>
      <s
        className="text-sm text-muted"
        aria-label={`Demo reference price ${formatMoney(reference)}`}
      >
        {formatMoney(reference)}
      </s>
    </div>
  );
}

export function ProductRating({ rating }: { rating: RatingSummary }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-muted sm:text-sm">
      {rating.count ? (
        <>
          <FiStar className="fill-clay text-clay" aria-hidden="true" />
          <span>{rating.average?.toFixed(1)}</span>
          <span>({rating.count})</span>
          {rating.includesDemoReviews && <span>· Sample</span>}
        </>
      ) : (
        <span>No reviews yet</span>
      )}
    </span>
  );
}

export function ProductCard({
  product,
  eager = false,
}: {
  product: ProductSummary;
  eager?: boolean;
}) {
  const [selected, setSelected] = useState(product.defaultColor);
  const color =
    product.colors.find((color) => color.color === selected) ??
    product.colors.find((color) => color.color === product.defaultColor) ??
    product.colors[0]!;
  const target = `/product/${product.slug}?variant=${encodeURIComponent(color.defaultVariantId)}`;

  return (
    <article className="min-w-0">
      <Link
        to={target}
        className="group relative block aspect-square overflow-hidden bg-accent-light"
        aria-label={`Explore ${product.name}`}
      >
        <GearImage
          src={color.primaryImageUrl}
          alt={`${product.name} in ${color.colorName}`}
          className="h-full w-full object-contain"
          eager={eager}
        />
        {color.hoverImageUrl && (
          <GearImage
            src={color.hoverImageUrl}
            alt={`${product.name}, alternate ${color.colorName} view`}
            className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
          />
        )}
        <span className="absolute left-3 top-3 bg-canvas px-2 py-1 text-xs font-semibold text-ink">
          {product.discountPercent}% launch
        </span>
        {!color.available && (
          <span className="absolute bottom-3 left-3 bg-canvas px-2 py-1 text-xs font-medium">
            Sold out
          </span>
        )}
      </Link>
      <div className="pt-4">
        <ProductRating rating={product.rating} />
        <h2 className="mt-2 min-h-12 font-display text-base font-bold leading-snug sm:min-h-14 sm:text-xl">
          <Link to={target} className="hover:text-pine">
            {product.name}
          </Link>
        </h2>
        <p className="mb-4 min-h-10 line-clamp-2 text-sm leading-5 text-muted">
          {product.shortDescription}
        </p>
        <ProductPrice
          price={color.startingPriceMinor}
          reference={color.compareAtPriceMinor}
          from={color.priceRangeMinor.min !== color.priceRangeMinor.max}
        />
        <div
          className="mb-4 mt-4 flex flex-wrap items-center gap-2"
          aria-label={`${product.name} colours`}
        >
          {product.colors.map((option) => (
            <button
              key={option.color}
              type="button"
              className={`flex h-8 w-8 items-center justify-center rounded-full border ${color.color === option.color ? 'border-ink' : 'border-transparent'}`}
              aria-label={`${product.name}: ${option.colorName}`}
              aria-pressed={color.color === option.color}
              onClick={() => setSelected(option.color)}
            >
              <span
                style={{ backgroundColor: option.colorHex }}
                className="h-5 w-5 rounded-full border border-ink/20"
              />
            </button>
          ))}
        </div>
        <Link
          to={target}
          className="inline-block border-b border-ink pb-1 text-sm font-semibold"
        >
          Explore Gear
        </Link>
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  loading = false,
}: {
  products: ProductSummary[];
  loading?: boolean;
}) {
  return (
    <div className="catalogue-grid" aria-busy={loading}>
      {products.map((product, index) => (
        <ProductCard
          key={`${product.id}:${product.defaultColor}`}
          product={product}
          eager={index < 4}
        />
      ))}
    </div>
  );
}

export function ProductSkeletons() {
  return (
    <div className="catalogue-grid" aria-label="Loading products">
      {Array.from({ length: 6 }, (item, index) => (
        <div key={index} className="motion-safe:animate-pulse">
          <div className="aspect-square bg-accent-light" />
          <div className="mt-4 h-4 w-2/3 bg-accent-light" />
          <div className="mt-4 h-5 w-3/4 bg-accent-light" />
          <div className="mt-4 h-4 bg-accent-light" />
        </div>
      ))}
    </div>
  );
}
