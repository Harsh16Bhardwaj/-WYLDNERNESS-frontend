import { Link } from 'react-router-dom';
import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { removeItem, setQuantity } from '../../redux/slices/cart-slice';
import { GearImage, ProductPrice } from '../products/ProductCard';
import { formatMoney } from '../../lib/currency';

export function QuantitySelector({
  value,
  maximum,
  change,
  disabled = false,
}: {
  value: number;
  maximum: number;
  change: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="inline-flex items-center border border-control bg-white"
      aria-label="Quantity controls"
    >
      <button
        type="button"
        onClick={() => change(value - 1)}
        disabled={disabled || value <= 1}
        aria-label="Decrease quantity"
        className="grid h-10 w-10 place-items-center disabled:opacity-30"
      >
        <FiMinus />
      </button>
      <span className="min-w-8 text-center text-sm" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => change(value + 1)}
        disabled={disabled || value >= maximum}
        aria-label="Increase quantity"
        className="grid h-10 w-10 place-items-center disabled:opacity-30"
      >
        <FiPlus />
      </button>
    </div>
  );
}

export function CartItems({
  compact = false,
  readOnly = false,
}: {
  compact?: boolean;
  readOnly?: boolean;
}) {
  const { items, quote } = useAppSelector((state) => state.cart);
  const dispatch = useAppDispatch();

  return (
    <ul className="divide-y divide-line">
      {items.map((item) => {
        const current = quote?.items.find((line) => line.variantId === item.variantId);
        const issues =
          quote?.issues.filter((issue) => issue.variantId === item.variantId) ?? [];
        const changed = current && current.unitPriceMinor !== item.priceMinor;
        return (
          <li
            key={item.variantId}
            className="py-6"
            aria-label={`${item.name}, ${item.color}, ${item.size}`}
          >
            <div className={`flex ${compact ? 'gap-4' : 'gap-5 sm:gap-7'}`}>
              <Link
                to={`/product/${item.slug}?variant=${encodeURIComponent(item.variantId)}`}
                className={`${compact ? 'h-24 w-24' : 'h-28 w-24 sm:h-36 sm:w-36'} shrink-0 bg-paper/40`}
              >
                <GearImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/product/${item.slug}?variant=${encodeURIComponent(item.variantId)}`}
                  className="font-display font-semibold"
                >
                  {item.name}
                </Link>
                <p className="mb-3 mt-1 text-xs capitalize text-muted">
                  {item.color} / {item.size}
                </p>
                <ProductPrice
                  price={current?.unitPriceMinor ?? item.priceMinor}
                  reference={
                    current?.originalUnitPriceMinor ??
                    item.compareAtPriceMinor ??
                    item.priceMinor
                  }
                />
                {changed && (
                  <p className="mt-2 text-xs text-clay">
                    Price changed from {formatMoney(item.priceMinor)}. Review the new price
                    below.
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  {readOnly ? (
                    <p className="text-sm text-muted">Quantity {item.quantity}</p>
                  ) : (
                    <QuantitySelector
                      value={item.quantity}
                      maximum={current?.maxOrderQuantity ?? item.maxOrderQuantity}
                      change={(quantity) =>
                        dispatch(
                          setQuantity({
                            variantId: item.variantId,
                            quantity,
                          }),
                        )
                      }
                    />
                  )}
                  {!readOnly && (
                    <button
                      onClick={() => dispatch(removeItem(item.variantId))}
                      className="flex min-h-10 items-center gap-1 text-xs text-muted underline"
                      aria-label={`Remove ${item.name}`}
                    >
                      <FiTrash2 />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
            {issues.map((issue) => (
              <p key={issue.code} className="mt-3 text-sm text-clay" role="alert">
                {issue.message}
              </p>
            ))}
          </li>
        );
      })}
    </ul>
  );
}
