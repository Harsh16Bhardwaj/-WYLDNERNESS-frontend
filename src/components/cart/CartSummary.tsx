import { useState, type ReactNode } from 'react';
import { FiArrowUpRight, FiCheck, FiShoppingBag, FiTag } from 'react-icons/fi';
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
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-5 font-display text-lg font-medium">
        <dt>Total payable</dt>
        <dd className="text-2xl font-semibold text-pine">{formatMoney(totals.payableMinor)}</dd>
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
      className={`overflow-hidden rounded-lg border border-line bg-white p-5 shadow-[0_8px_30px_-20px_rgba(17,23,20,0.25)] sm:p-6 ${action ? 'flex min-h-0 flex-1 flex-col overflow-y-auto' : ''}`}
      aria-label="Order summary"
    >
      <div className="mb-5 flex items-center gap-3 border-b border-line pb-5">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-pine text-white"><FiShoppingBag aria-hidden="true" /></span>
        <div>
          <p className="label-mono mb-1">The final details</p>
          <h2 className="font-display text-xl font-medium">Order summary</h2>
        </div>
      </div>
      {coupons && (
        <>
          <button
            onClick={() => setOpen(true)}
            className="mb-5 flex min-h-14 w-full items-center justify-between gap-3 rounded-md border border-dashed border-pine/50 bg-white px-3 py-3 text-left text-xs font-medium text-pine transition-colors hover:border-pine"
          >
            <span className="flex items-center gap-2">
              <FiTag />
              {cart.couponCode ?? 'Explore offers for your bag'}
            </span>
            <FiArrowUpRight aria-hidden="true" className="shrink-0" />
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
        <p className="mt-5 flex items-start gap-2 rounded-md border border-pine/15 bg-accent-light p-3 text-xs font-medium leading-relaxed text-pine">
          <FiCheck aria-hidden="true" className="mt-0.5 shrink-0" /> You save {formatMoney(cart.quote.totalSavingsMinor)} on this order
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted">
        Free delivery from ₹5,000 before coupons, otherwise ₹99. Prices include tax.
      </p>
      {action && <div className="mt-auto pt-5">{action}<p className="mt-3 text-center text-[11px] text-muted">Cash on delivery · Review before placing your order</p></div>}
    </section>
  );
}
