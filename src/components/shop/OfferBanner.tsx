import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api-client';
import { formatMoney } from '../../lib/currency';
import type { CouponOffer } from '../../features/cart/types';

type Coupon = NonNullable<CouponOffer['coupon']>;

// Offers are marketing only: anything that fails to load simply is not shown.
export function fetchOffers(signal: AbortSignal) {
  return apiRequest<{ offers: CouponOffer[] }>('/coupons/available', {
    method: 'POST',
    signal,
    body: JSON.stringify({ items: [] }),
  }).then((result) =>
    result.offers.filter((offer) => offer.coupon && offer.coupon.customerType !== 'returning'),
  );
}

export function offerHeadline(coupon: Coupon) {
  return coupon.discountType === 'percentage'
    ? `${coupon.discountValue}% off`
    : `${formatMoney(coupon.discountValue)} off`;
}

export function offerCondition(coupon: Coupon) {
  const minimum = coupon.minSubtotalMinor
    ? `on orders over ${formatMoney(coupon.minSubtotalMinor)}`
    : 'on any order';
  const scope = coupon.collectionGroups.length
    ? ` · ${coupon.collectionGroups.join(', ')} only`
    : '';

  return `${coupon.customerType === 'new' ? 'First order, ' : ''}${minimum}${scope}`;
}

export function CouponCode({ code, light = false }: { code: string; light?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked; the code stays visible to copy by hand.
    }
  }

  return (
    <button
      onClick={copy}
      aria-label={`Copy code ${code}`}
      className={`flex w-fit items-center gap-3 rounded-md border border-dashed px-3 py-1.5 font-mono text-xs tracking-[0.12em] ${light ? 'border-white/60 hover:bg-white/10' : 'border-pine/60 hover:bg-white'}`}
    >
      {code}
      <span className="text-[10px] opacity-70">{copied ? 'Copied ✓' : 'Copy'}</span>
    </button>
  );
}

const photoPairs = [
  ['strata-shell', 'monolith-45'],
  ['ember-lantern', 'switchback-mid'],
  ['ridge-merino-ls', 'moraine-parka'],
  ['monolith-32', 'strata-shell'],
];

export function OfferBanner() {
  const [offers, setOffers] = useState<CouponOffer[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchOffers(controller.signal)
      .then((result) => setOffers(result.slice(0, 4)))
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (paused || offers.length < 2) {
      return;
    }

    const timer = setInterval(() => setIndex((value) => (value + 1) % offers.length), 5000);
    return () => clearInterval(timer);
  }, [paused, offers.length]);

  if (!offers.length) {
    return <div className="mb-6 h-40 rounded-lg bg-[#eeeee7] sm:h-44" aria-hidden="true" />;
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Current offers"
      className="relative mb-6 h-40 overflow-hidden rounded-lg bg-pine text-white sm:h-44"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {offers.map((offer, offerIndex) => {
        const coupon = offer.coupon!;
        const active = offerIndex === index;

        return (
          <div
            key={offer.code}
            aria-hidden={!active}
            className={`absolute inset-0 flex transition-opacity duration-700 ${active ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <div className="flex min-w-0 flex-1 flex-col justify-center px-6 sm:px-10">
              <p className="label-mono text-white/70">
                Offer 0{offerIndex + 1} / 0{offers.length} · {coupon.title}
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium sm:text-4xl">
                {offerHeadline(coupon)}
              </h2>
              <p className="mt-1 text-sm text-white/80 first-letter:uppercase">
                {offerCondition(coupon)}
              </p>
              <div className="mt-3">{active && <CouponCode code={offer.code} light />}</div>
            </div>
            <div className="hidden h-full sm:flex">
              {photoPairs[offerIndex % photoPairs.length]!.map((photo) => (
                <img
                  key={photo}
                  src={`/editorial/field/${photo}.webp`}
                  alt=""
                  className="aspect-square h-full object-cover last:hidden lg:last:block"
                />
              ))}
            </div>
          </div>
        );
      })}
      <div className="absolute bottom-4 right-5 flex gap-2">
        {offers.map((offer, offerIndex) => (
          <button
            key={offer.code}
            aria-label={`Show offer ${offerIndex + 1}`}
            aria-current={offerIndex === index}
            onClick={() => setIndex(offerIndex)}
            className={`h-0.5 transition-all ${offerIndex === index ? 'w-8 bg-white' : 'w-4 bg-white/40'}`}
          />
        ))}
      </div>
    </section>
  );
}
