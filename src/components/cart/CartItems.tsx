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
      className="inline-flex items-center rounded-md border border-line bg-white"
      aria-label="Quantity controls"
    >
      <button
        type="button"
        onClick={() => change(value - 1)}
        disabled={disabled || value <= 1}
        aria-label="Decrease quantity"
        className="grid h-10 w-10 place-items-center rounded-md hover:bg-accent-light disabled:opacity-30"
      >
        <FiMinus strokeWidth={2.5} />
      </button>
      <span className="min-w-8 text-center text-base font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => change(value + 1)}
        disabled={disabled || value >= maximum}
        aria-label="Increase quantity"
        className="grid h-10 w-10 place-items-center rounded-md hover:bg-accent-light disabled:opacity-30"
      >
        <FiPlus strokeWidth={2.5} />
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
    <ul className="space-y-3">
      {items.map((item) => {
        const current = quote?.items.find((line) => line.variantId === item.variantId);
        const issues =
          quote?.issues.filter((issue) => issue.variantId === item.variantId) ?? [];
        const changed = current && current.unitPriceMinor !== item.priceMinor;
        const unitPrice = current?.unitPriceMinor ?? item.priceMinor;
        const productLink = `/product/${item.slug}?variant=${encodeURIComponent(item.variantId)}`;

        return (
          <li
            key={item.variantId}
            className={`rounded-lg border border-line bg-white transition-colors hover:border-pine/30 ${compact ? 'p-3' : 'p-3 sm:p-5'}`}
            aria-label={`${item.name}, ${item.color}, ${item.size}`}
          >
            <div className="flex gap-3 sm:gap-4">
              <Link
                to={productLink}
                className={`${compact ? 'h-20 w-20' : 'h-24 w-24 sm:h-36 sm:w-32'} shrink-0 overflow-hidden rounded-md bg-accent-light`}
              >
                <GearImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-contain p-2"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <Link to={productLink} className="font-display text-sm font-medium leading-snug hover:text-pine sm:text-base">
                    {item.name}
                  </Link>
                  <strong className="shrink-0 font-display text-sm font-semibold text-pine sm:text-base">
                    {formatMoney(unitPrice * item.quantity)}
                  </strong>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs capitalize">
                  <span className="rounded-sm border border-line px-2 py-0.5 text-muted">{item.color}</span>
                  <span className="rounded-sm border border-line px-2 py-0.5 text-muted">Size {item.size}</span>
                </div>
                {!compact && (
                  <div className="mt-3">
                    <ProductPrice
                      price={unitPrice}
                      reference={
                        current?.originalUnitPriceMinor ??
                        item.compareAtPriceMinor ??
                        item.priceMinor
                      }
                    />
                  </div>
                )}
                {changed && (
                  <p className="mt-2 text-xs text-clay">
                    Price changed from {formatMoney(item.priceMinor)}. Review the new price
                    below.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {readOnly ? (
                    <p className="text-sm text-muted">Quantity {item.quantity}</p>
                  ) : (
                    <>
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
                      <button
                        onClick={() => dispatch(removeItem(item.variantId))}
                        className="ml-auto flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted hover:bg-rust/10 hover:text-rust sm:ml-0 sm:px-3"
                        aria-label={`Remove ${item.name}`}
                      >
                        <FiTrash2 aria-hidden="true" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            {issues.map((issue) => (
              <p key={issue.code} className="mt-3 rounded-lg bg-rust/5 px-3 py-2 text-sm text-rust" role="alert">
                {issue.message}
              </p>
            ))}
          </li>
        );
      })}
    </ul>
  );
}
