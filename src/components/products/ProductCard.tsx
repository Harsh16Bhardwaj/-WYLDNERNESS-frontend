import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiStar } from 'react-icons/fi';
import { RidgeMark } from '../Illustrations';
import type { ProductDetail, ProductSummary, ProductVariant, RatingSummary } from '../../features/products/types';
import { formatMoney } from '../../lib/currency';
import { apiRequest, toApiError } from '../../lib/api-client';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { addItem } from '../../redux/slices/cart-slice';
import { createCartItem } from '../../features/cart/cart-item';
import { useCartDrawer } from '../cart/CartDrawer';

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
      aria-label={`${alt} | image unavailable`}
      className={`flex flex-col items-center justify-center gap-2 bg-[#eeeee7] p-4 text-[#b9bfb2] ${className}`}
    >
      <RidgeMark className="h-7 w-8" strokeWidth={5} />
      <span className="label-mono">Image unavailable</span>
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
  large = false,
}: {
  price: number;
  reference: number;
  from?: boolean;
  large?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-baseline font-display ${large ? 'gap-x-3 gap-y-1' : 'gap-x-2 gap-y-1'}`}>
      <span className={`font-extrabold text-deal ${large ? 'text-3xl sm:text-4xl' : 'text-lg sm:text-xl'}`}>
        {from && <span className="mr-1 text-xs font-medium">From</span>}
        {formatMoney(price)}
      </span>
      {reference > price && (
        <>
          <s className={`text-muted ${large ? 'text-base' : 'text-sm'}`} aria-label={`Was ${formatMoney(reference)}`}>
            {formatMoney(reference)}
          </s>
          <span className={`font-bold text-deal ${large ? 'rounded-sm bg-deal/10 px-2 py-0.5 text-sm' : 'text-xs'}`}>
            {Math.round((1 - price / reference) * 100)}% off
          </span>
        </>
      )}
    </div>
  );
}

export function ProductRating({ rating }: { rating: RatingSummary }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-muted sm:text-sm">
      {rating.count ? (
        <>
          <FiStar className="fill-pine text-pine" aria-hidden="true" />
          <span>{rating.average?.toFixed(1)}</span>
          <span>({rating.count})</span>
        </>
      ) : (
        <span>No reviews yet</span>
      )}
    </span>
  );
}

function QuickAdd({ product, color }: { product: ProductSummary; color: string }) {
  const dispatch = useAppDispatch();
  const { openCart } = useCartDrawer();
  const cartItems = useAppSelector((state) => state.cart.items);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [variantId, setVariantId] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const available = product.colors.find((option) => option.color === color)?.available;

  async function add() {
    setPending(true);
    setMessage('');
    setError('');

    try {
      const detail = await apiRequest<ProductDetail>(`/products/${encodeURIComponent(product.slug)}`);
      // Respect the card's selected colour and any variant-level shop filters.
      const options = detail.variants.filter((variant) =>
        variant.options.color === color &&
        product.matchingVariantIds.includes(variant.id) &&
        variant.availableStock > 0 && variant.maxOrderQuantity > 0,
      );
      setVariants(options);

      if (!options.length) {
        setError('This option is sold out. Try another colour.');
        return;
      }

      if (options.length > 1 && !variantId) {
        setMessage('Choose a size, then add to bag.');
        return;
      }

      const variant = variantId ? options.find((option) => option.id === variantId) : options[0];
      if (!variant) {
        setVariantId('');
        setError('That size is no longer available. Choose another size.');
        return;
      }

      const quantity = cartItems.find((item) => item.variantId === variant.id)?.quantity ?? 0;
      const limit = Math.min(variant.availableStock, variant.maxOrderQuantity);
      if (quantity >= limit) {
        setError('You already have the maximum available quantity in your bag.');
        return;
      }

      dispatch(addItem(createCartItem(detail, { ...variant, maxOrderQuantity: limit })));
      openCart();
      setMessage(`Added ${variant.options.color} / ${variant.options.size} to your bag.`);
    } catch (error) {
      setError(toApiError(error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {variants.length > 1 && (
        <select
          aria-label={`Size for ${product.name}`}
          value={variantId}
          disabled={pending}
          onChange={(event) => {
            setVariantId(event.target.value);
            setMessage('');
            setError('');
          }}
          className="order-2 col-span-2 min-h-11 w-full rounded-md border border-control bg-white px-2 text-sm"
        >
          <option value="">Choose size / capacity</option>
          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.options.size} | {formatMoney(variant.priceMinor)}
            </option>
          ))}
        </select>
      )}
      <button
        type="button"
        aria-label={`Add ${product.name} to bag`}
        title={available ? 'Add to Bag' : 'Unavailable'}
        disabled={!available || pending || (variants.length > 1 && !variantId)}
        onClick={() => void add()}
        className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md border border-pine bg-pine px-2 text-white shadow-sm transition-colors hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine active:bg-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-paper disabled:text-muted disabled:shadow-none sm:px-3"
      >
        <FiPlus aria-hidden="true" className={`h-5 w-5 ${pending ? 'motion-safe:animate-pulse' : ''}`} />
        <span className="hidden text-xs font-semibold sm:inline">
          {pending ? 'Adding…' : available ? 'Add' : 'Unavailable'}
        </span>
      </button>
      <p role="status" className="order-3 col-span-2 text-xs text-pine empty:hidden">{message}</p>
      {error && <p role="alert" className="order-3 col-span-2 text-xs text-clay">{error}</p>}
    </>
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

  // The title link stretches over the card; swatches and quick add sit above it.
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-accent-light">
        <GearImage
          src={color.primaryImageUrl}
          alt={`${product.name} in ${color.colorName}`}
          className={`h-full w-full object-contain transition duration-500 group-hover:scale-105 ${color.available ? '' : 'opacity-50 grayscale'}`}
          eager={eager}
        />
        {color.hoverImageUrl && color.available && (
          <GearImage
            src={color.hoverImageUrl}
            alt={`${product.name}, alternate ${color.colorName} view`}
            className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
          />
        )}
        <span className="absolute left-3 top-3 rounded-sm bg-pine px-2 py-0.5 text-xs font-bold text-white">
          −{product.discountPercent}%
        </span>
        {product.badge === 'New' && (
          <span className="absolute right-3 top-3 rounded-sm bg-pine px-2 py-0.5 text-xs font-bold text-white">
            New
          </span>
        )}
        {!color.available && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-2 text-center text-xs font-bold tracking-[0.2em] text-white uppercase">
            Sold out
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <ProductRating rating={product.rating} />
        <h2 className="mt-1.5 font-display text-sm font-medium leading-snug sm:text-base">
          <Link
            to={target}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h2>
        <p className="mb-3 mt-1 line-clamp-2 text-xs leading-5 text-muted sm:text-sm">
          {product.shortDescription}
        </p>
        <div className="mt-auto">
          <ProductPrice
            price={color.startingPriceMinor}
            reference={color.compareAtPriceMinor}
            from={color.priceRangeMinor.min !== color.priceRangeMinor.max}
          />
          <div className="relative z-10 mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2">
            <div
              className="flex min-w-0 flex-wrap items-center gap-0.5"
              aria-label={`${product.name} colours`}
            >
              {product.colors.map((option) => (
                <button
                  key={option.color}
                  type="button"
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${color.color === option.color ? 'border-ink' : 'border-transparent'}`}
                  aria-label={`${product.name}: ${option.colorName}`}
                  aria-pressed={color.color === option.color}
                  onClick={() => setSelected(option.color)}
                >
                  <span
                    style={{ backgroundColor: option.colorHex }}
                    className="h-4.5 w-4.5 rounded-full border border-ink/20"
                  />
                </button>
              ))}
            </div>
            <QuickAdd
              key={`${product.id}:${color.color}:${product.matchingVariantIds.join(',')}`}
              product={product}
              color={color.color}
            />
          </div>
        </div>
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
        <div key={index} className="overflow-hidden rounded-lg border border-line bg-white motion-safe:animate-pulse">
          <div className="aspect-square bg-accent-light" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 rounded bg-accent-light" />
            <div className="h-4 w-3/4 rounded bg-accent-light" />
            <div className="h-5 w-1/2 rounded bg-accent-light" />
          </div>
        </div>
      ))}
    </div>
  );
}
