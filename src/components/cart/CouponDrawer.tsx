import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FiTag, FiLock } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { setCoupon } from '../../redux/slices/cart-slice';
import type { CouponOffer, CartIssue } from '../../features/cart/types';
import { apiRequest, toApiError } from '../../lib/api-client';
import { formatMoney } from '../../lib/currency';
import { Modal } from '../Modal';

export function CouponDrawer({ open, close }: { open: boolean; close: () => void }) {
  const cart = useAppSelector((state) => state.cart);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const dispatch = useAppDispatch();
  const [offers, setOffers] = useState<CouponOffer[]>([]);
  const [recommended, setRecommended] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const validation = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const controller = new AbortController();
    validation.current?.abort();
    setValidating(false);
    setLoading(true);
    setOffers([]);
    setError(null);

    apiRequest<{
      offers: CouponOffer[];
      recommendedCode: string | null;
    }>('/coupons/available', {
      method: 'POST',
      signal: controller.signal,
      body: JSON.stringify({
        items: cart.items.map(({ variantId, quantity }) => ({
          variantId,
          quantity,
        })),
      }),
    })
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        setOffers(result.offers);
        setRecommended(result.recommendedCode);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(toApiError(error).message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
      validation.current?.abort();
    };
  }, [open, cart.revision, userId, retry]);

  function apply(value: string) {
    dispatch(setCoupon(value));
    close();
  }

  async function validate(event: FormEvent) {
    event.preventDefault();
    if (validating || !code.trim()) {
      return;
    }
    const controller = new AbortController();
    validation.current = controller;
    setValidating(true);
    setError(null);

    try {
      const result = await apiRequest<
        CouponOffer & {
          cartIssues: CartIssue[];
        }
      >('/coupons/validate', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          items: cart.items.map(({ variantId, quantity }) => ({
            variantId,
            quantity,
          })),
          couponCode: code.trim(),
        }),
      });

      if (controller.signal.aborted) {
        return;
      }
      if (result.eligible) {
        apply(result.code);
      } else {
        setError(result.reason ?? 'This coupon is not eligible.');
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(toApiError(error).message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setValidating(false);
      }
    }
  }

  return (
    <Modal
      open={open}
      close={close}
      title="A little more outside, for less"
      className="coupon-drawer"
    >
      <p className="my-5 text-sm text-muted">
        One offer per order. Savings use current launch prices.
      </p>
      <form onSubmit={validate} className="mb-6 flex gap-2">
        <label htmlFor="coupon-code" className="sr-only">
          Coupon code
        </label>
        <input
          id="coupon-code"
          className="form-input min-w-0 flex-1 uppercase"
          placeholder="Enter coupon code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={40}
        />
        <button className="button-primary" disabled={validating || !code.trim()}>
          {validating ? 'Checking…' : 'Apply'}
        </button>
      </form>
      {error && (
        <div role="alert" className="mb-5 text-sm text-clay">
          {error}
          <button onClick={() => setRetry((value) => value + 1)} className="ml-3 underline">
            Refresh offers
          </button>
        </div>
      )}
      {loading && <p role="status">Finding offers for your bag…</p>}
      <div className="space-y-4">
        {offers.map((offer) => (
          <article
            key={offer.code}
            className={`border p-5 ${offer.code === recommended ? 'border-pine bg-lichen/10' : 'border-line bg-white'}`}
          >
            {offer.code === recommended && (
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-pine">
                Best eligible saving
              </p>
            )}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-medium">{offer.coupon?.title}</h3>
                <p className="mt-2 flex items-center gap-2 font-mono text-sm">
                  <FiTag />
                  {offer.code}
                </p>
              </div>
              <strong className="text-pine">
                {offer.eligible ? (
                  formatMoney(offer.savingsMinor)
                ) : (
                  <FiLock aria-label="Locked offer" />
                )}
              </strong>
            </div>
            <p className="mt-3 text-sm text-muted">
              {offer.coupon?.discountType === 'percentage'
                ? `${offer.coupon.discountValue}% off`
                : formatMoney(offer.coupon?.discountValue ?? 0)}
              {offer.coupon?.maxDiscountMinor
                ? ` · Up to ${formatMoney(offer.coupon.maxDiscountMinor)}`
                : ''}
            </p>
            <p className="mt-1 text-xs text-muted">
              Minimum eligible spend {formatMoney(offer.coupon?.minSubtotalMinor ?? 0)}
              {offer.coupon?.collectionGroups.length
                ? ` · ${offer.coupon.collectionGroups.join(', ').toUpperCase()} only`
                : ''}
            </p>
            <p className="mt-1 text-xs text-muted">
              Expires {new Date(offer.coupon?.expiresAt ?? '').toLocaleDateString('en-IN')}
            </p>
            {offer.reason && <p className="mt-3 text-sm text-clay">{offer.reason}</p>}
            <button
              className="mt-4 min-h-10 text-sm font-semibold text-pine underline disabled:text-muted"
              disabled={!offer.eligible}
              onClick={() => apply(offer.code)}
            >
              Apply {offer.code}
            </button>
          </article>
        ))}
      </div>
      {!userId && (
        <Link
          to="/login?redirect=%2Fcart"
          onClick={close}
          className="mt-6 block text-sm underline"
        >
          Sign in to unlock account offers
        </Link>
      )}
    </Modal>
  );
}
