import { useState, type ReactNode } from 'react';
import { FiTag } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import {
  acceptQuotePrices,
  fetchCartQuote,
  removeCoupon,
  selectCartSubtotal,
  selectPricesChanged,
} from '../../redux/slices/cart-slice';
import { formatMoney } from '../../lib/currency';
import { CouponDrawer } from './CouponDrawer';

export function CartPriceBreakdown({
  totals,
}: {
  totals: {
    originalTotalMinor: number;
    subtotalMinor: number;
    productSavingsMinor: number;
    couponSavingsMinor: number;
    deliveryChargeMinor: number;
    payableMinor: number;
  };
}) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between gap-4 text-muted">
        <dt>Original merchandise</dt>
        <dd>{formatMoney(totals.originalTotalMinor)}</dd>
      </div>
      <div className="flex justify-between gap-4 text-deal">
        <dt>Launch savings</dt>
        <dd>−{formatMoney(totals.productSavingsMinor)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Merchandise subtotal</dt>
        <dd>{formatMoney(totals.subtotalMinor)}</dd>
      </div>
      <div className="flex justify-between gap-4 text-deal">
        <dt>Coupon savings</dt>
        <dd>−{formatMoney(totals.couponSavingsMinor)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Standard delivery</dt>
        <dd>{totals.deliveryChargeMinor ? formatMoney(totals.deliveryChargeMinor) : 'Free'}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-line pt-4 font-display text-lg font-bold">
        <dt>Total payable</dt>
        <dd className="text-deal">{formatMoney(totals.payableMinor)}</dd>
      </div>
    </dl>
  );
}

// With an action (the checkout button), the summary fills its column and pins the action
// to the bottom of the card.
export function CartSummary({ coupons = true, action }: { coupons?: boolean; action?: ReactNode }) {
  const cart = useAppSelector((state) => state.cart);
  const subtotal = useAppSelector(selectCartSubtotal);
  const changed = useAppSelector(selectPricesChanged);
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);

  return (
    <section
      className={`card p-5 ${action ? 'flex min-h-0 flex-1 flex-col overflow-y-auto' : ''}`}
      aria-label="Order summary"
    >
      <h2 className="mb-4 font-display text-lg font-medium">Order summary</h2>
      {coupons && (
        <>
          <button
            onClick={() => setOpen(true)}
            className="mb-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-dashed border-pine bg-accent-light px-4 text-left text-sm font-semibold text-pine"
          >
            <span className="flex items-center gap-2">
              <FiTag />
              {cart.couponCode ?? 'Explore offers for your bag'}
            </span>
            <span>→</span>
          </button>
          {cart.couponCode && (
            <button
              onClick={() => dispatch(removeCoupon())}
              className="mb-5 text-xs text-muted underline"
            >
              Remove {cart.couponCode}
            </button>
          )}
          <CouponDrawer open={open} close={() => setOpen(false)} />
        </>
      )}
      {cart.quote ? (
        <CartPriceBreakdown totals={cart.quote} />
      ) : (
        <p className="text-sm text-muted">Merchandise estimate: {formatMoney(subtotal)}</p>
      )}
      {(cart.quoteStatus === 'loading' || cart.quoteStatus === 'idle') && (
        <p role="status" className="mt-5 text-sm text-muted">
          Checking current prices, offers and availability…
        </p>
      )}
      {cart.quoteError && (
        <p role="alert" className="mt-5 text-sm text-clay">
          {cart.quoteError}
          <button className="ml-2 underline" onClick={() => void dispatch(fetchCartQuote())}>
            Retry
          </button>
        </p>
      )}
      {cart.quote?.issues
        .filter((issue) => !issue.variantId)
        .map((issue) => (
          <p role="alert" key={issue.code} className="mt-4 text-sm text-clay">
            {issue.message}
          </p>
        ))}
      {changed && (
        <div className="mt-5 text-sm text-clay">
          <p>Some prices have changed. Review the updated line prices before continuing.</p>
          <button
            onClick={() => dispatch(acceptQuotePrices())}
            className="mt-3 font-semibold underline"
          >
            Accept current prices
          </button>
        </div>
      )}
      {cart.quote && cart.quote.totalSavingsMinor > 0 && (
        <p className="mt-4 rounded-lg bg-deal/10 p-3 text-sm font-semibold text-deal">
          You save {formatMoney(cart.quote.totalSavingsMinor)} on this order
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Free delivery from ₹5,000 before coupons, otherwise ₹99. Prices include tax.
      </p>
      {action && <div className="mt-auto pt-5">{action}</div>}
    </section>
  );
}
