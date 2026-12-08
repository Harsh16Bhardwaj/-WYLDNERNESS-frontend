import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiCreditCard, FiHelpCircle, FiPackage } from 'react-icons/fi';
import { useAppSelector } from '../redux/hooks';
import { apiRequest } from '../lib/api-client';
import type { ProductListResponse, ProductSummary } from '../features/products/types';
import type { CouponOffer } from '../features/cart/types';
import { trekTemplates } from '../features/checklist/templates';
import { ProductCard } from '../components/products/ProductCard';
import { CollectionRow } from '../components/shop/ShopControls';
import {
  CouponCode,
  fetchOffers,
  offerCondition,
  offerHeadline,
} from '../components/shop/OfferBanner';
import { TrekPhoto } from '../components/Illustrations';

const slides = [
  {
    label: 'Wilderness, considered.',
    title: ['A little further.', 'A little quieter.'],
    text: 'Layers for the changing sky. Essentials for taking the long way.',
    cta: 'Explore the collection',
    to: '/shop',
    image: '/editorial/mountains.jpg',
    position: '50% 52%',
  },
  {
    label: 'Dwell / Life around camp',
    title: ['For the nights', 'outside.'],
    text: 'Shelter, light and a warm place to sit when the trail ends.',
    cta: 'Explore camp',
    to: '/shop/dwell',
    image: '/editorial/camp.jpg',
    position: '50% 70%',
  },
];

const collectionNotes: Record<string, string> = {
  wear: 'Layers & trail clothing',
  carry: 'Packs & shelter',
  dwell: 'Life around camp',
};

// The two most recently added packing lists.
const newTreks = ['monsoon', 'desert'];

function Hero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) {
      return;
    }

    const timer = setInterval(() => setIndex((value) => (value + 1) % slides.length), 7000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative isolate h-[min(72dvh,620px)] min-h-96 overflow-hidden text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, slideIndex) => {
        const active = slideIndex === index;

        return (
          <div
            key={slide.to}
            aria-roledescription="slide"
            aria-label={`${slideIndex + 1} of ${slides.length}`}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-1000 ${active ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <img
              src={slide.image}
              alt=""
              fetchPriority={slideIndex === 0 ? 'high' : 'auto'}
              className="absolute inset-0 -z-10 h-full w-full object-cover"
              style={{ objectPosition: slide.position }}
            />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,28,22,.55),rgba(11,28,22,.08)_72%),linear-gradient(0deg,rgba(11,28,22,.4),transparent_60%)]" />
            <div
              className={`mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-14 transition-opacity duration-300 sm:px-10 lg:px-14 ${active ? 'opacity-100 delay-500' : 'opacity-0'}`}
            >
              <p className="label-mono text-white/85">{slide.label}</p>
              <h1 className="mt-4 font-display text-4xl font-medium leading-[1.05] sm:text-6xl">
                {slide.title[0]}
                <br />
                {slide.title[1]}
              </h1>
              <p className="mt-4 max-w-72 text-sm leading-relaxed text-white/85">{slide.text}</p>
              <Link
                to={slide.to}
                tabIndex={active ? 0 : -1}
                className="quiet-link mt-7 w-fit gap-6 hover:text-lichen"
              >
                {slide.cta} <FiArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        );
      })}
      <div className="absolute bottom-6 right-6 flex gap-2 sm:right-10">
        {slides.map((slide, slideIndex) => (
          <button
            key={slide.to}
            aria-label={`Show slide ${slideIndex + 1}`}
            aria-current={slideIndex === index}
            onClick={() => setIndex(slideIndex)}
            className={`h-0.5 transition-all ${slideIndex === index ? 'w-10 bg-white' : 'w-5 bg-white/45'}`}
          />
        ))}
      </div>
    </section>
  );
}

function SectionHead({
  label,
  title,
  link,
}: {
  label: string;
  title: string;
  link?: { to: string; text: string };
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-6">
      <div>
        <p className="label-mono">{label}</p>
        <h2 className="mt-2 font-display text-2xl font-medium sm:text-3xl">{title}</h2>
      </div>
      {link && (
        <Link to={link.to} className="quiet-link shrink-0 text-xs">
          {link.text} <FiArrowUpRight aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  const groups = useAppSelector((state) => state.navigation.groups);
  const [products, setProducts] = useState<ProductSummary[] | null>(null);
  const [offers, setOffers] = useState<CouponOffer[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = 'WYLDERNESS | Outdoor gear for the long way round';
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<ProductListResponse>('/products', { signal: controller.signal })
      .then((result) => setProducts(result.items))
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      });
    fetchOffers(controller.signal)
      .then((result) => setOffers(result.slice(0, 4)))
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  const collections = [
    ...groups.map((group) => ({
      id: group.id,
      to: `/shop/${group.id}`,
      name: group.name.charAt(0) + group.name.slice(1).toLowerCase(),
      note: collectionNotes[group.id] ?? `${group.categories.length} categories`,
    })),
    { id: '', to: '/shop', name: 'All gear', note: 'The complete collection' },
  ];
  const deals = [...(products ?? [])]
    .sort((first, second) => second.discountPercent - first.discountPercent)
    .slice(0, 4);
  const newArrivals = (products ?? []).filter((product) => product.badge === 'New').slice(0, 4);

  return (
    <div>
      <Hero />

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {collections.length > 1 && (
          <div className="mt-10">
            <CollectionRow items={collections} />
          </div>
        )}

        {failed ? (
          <p className="mt-20 text-sm text-muted">
            Products couldn’t be loaded right now.{' '}
            <Link to="/shop" className="font-semibold text-pine underline">
              Open the shop
            </Link>
          </p>
        ) : !products ? (
          <div
            className="mt-20 grid grid-cols-2 gap-4 md:grid-cols-4"
            aria-label="Loading products"
          >
            {Array.from({ length: 4 }, (item, index) => (
              <div
                key={index}
                className="aspect-[3/4] rounded-lg bg-[#eeeee7] motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <section className="mt-16">
              <SectionHead
                label="Launch prices"
                title="The best deals right now"
                link={{ to: '/shop', text: 'Shop all' }}
              />
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
                {deals.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
            {newArrivals.length > 0 && (
              <section className="mt-16">
                <SectionHead
                  label="Just in"
                  title="New arrivals"
                  link={{ to: '/shop?quick=new', text: 'View all' }}
                />
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
                  {newArrivals.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {offers.length > 0 && (
          <section className="mt-16" aria-label="Offers">
            <p className="label-mono mb-3">Offers / Use at checkout</p>
            <div className="grid grid-cols-2 border-y border-line bg-white lg:grid-cols-4">
              {offers.map((offer, index) => (
                <article
                  key={offer.code}
                  className={`flex flex-col gap-2 py-4 pr-4 ${index % 2 ? 'border-l border-line pl-4' : ''} ${index > 1 ? 'border-t border-line lg:border-t-0' : ''} ${index === 2 ? 'lg:border-l lg:pl-4' : ''}`}
                >
                  <p className="font-display text-xl font-medium text-deal">
                    {offerHeadline(offer.coupon!)}
                    <span className="mt-0.5 block font-sans text-xs font-normal text-muted first-letter:uppercase">
                      {offerCondition(offer.coupon!)}
                    </span>
                  </p>
                  <CouponCode code={offer.code} />
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="mt-20">
          <SectionHead
            label="Packing lists / New treks added"
            title="Where are you headed?"
            link={{ to: '/checklist', text: 'All packing lists' }}
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {trekTemplates.map((trek) => (
              <Link key={trek.id} to={`/checklist?trek=${trek.id}`} className="group">
                <span className="relative block overflow-hidden rounded-lg bg-paper">
                  <TrekPhoto
                    id={trek.id}
                    className="aspect-[4/5] w-full transition-transform duration-700 group-hover:scale-105"
                  />
                  {newTreks.includes(trek.id) && (
                    <span className="absolute left-3 top-3 rounded-sm bg-pine px-2 py-0.5 text-white font-mono text-[10px] tracking-widest uppercase">
                      New
                    </span>
                  )}
                </span>
                <strong className="mt-3 block font-display text-[15px] font-medium group-hover:text-pine">
                  {trek.name} ↗
                </strong>
                <span className="text-xs text-muted">
                  {trek.gear.length + trek.supplies.length} things to pack
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="shopping-help-title" className="mt-20 border-t border-line py-12 sm:mt-24 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <div>
              <p className="label-mono">Good to know</p>
              <h2 id="shopping-help-title" className="mt-3 max-w-sm font-display text-3xl font-medium leading-tight sm:text-4xl">
                Before you head out.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                A few practical details, from finding your fit to following your order.
              </p>
              <Link to="/help" className="quiet-link mt-6 w-fit gap-5 text-xs text-pine">
                Visit the help centre <FiArrowUpRight aria-hidden="true" />
              </Link>
            </div>
            <div className="border-t border-line">
              {[
                {
                  question: 'How do I choose my size?',
                  answer: 'Choose a colour and available size on the product page. Quick add also lets you pick a size on the card when there is more than one option. Check the selected colour and size in your bag before checkout.',
                },
                {
                  question: 'How can I pay?',
                  answer: 'Orders use cash on delivery. Your bag and checkout show the product prices, any eligible coupon savings, delivery charge and final payable amount before you place the order.',
                },
                {
                  question: 'Where can I follow my order?',
                  answer: 'Sign in and open Your orders from your account. Choose an order to see its purchase details and open its tracking timeline. You can return to the same order after leaving the site.',
                },
                {
                  question: 'Can I save my packing list?',
                  answer: 'Yes. Packed items, gear you own and your custom additions are saved in this browser. Come back on the same browser to pick up where you left off; your list does not sync between devices.',
                },
              ].map((item) => (
                <details key={item.question} className="group border-b border-line">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-5 text-sm font-medium transition-colors hover:text-pine [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper text-lg font-normal text-pine group-open:bg-pine group-open:text-white">
                      <span className="group-open:hidden">+</span>
                      <span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <p className="max-w-xl pb-5 pr-9 text-sm leading-relaxed text-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <nav aria-label="Shopping services" className="grid divide-y divide-line border-t border-line py-3 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-8">
          {[
            { icon: FiCreditCard, title: 'Pay on delivery', note: 'Review your total before ordering', to: '/help' },
            { icon: FiPackage, title: 'Your order, in view', note: 'Order details and tracking in your account', to: '/account/orders' },
            { icon: FiHelpCircle, title: 'A little help', note: 'Sizing, accounts and shopping basics', to: '/help' },
          ].map(({ icon: Icon, title, note, to }) => (
            <Link key={title} to={to} className="group flex items-center gap-4 py-5 transition-colors hover:text-pine sm:px-5 sm:py-2 sm:first:pl-0 sm:last:pr-0">
              <Icon aria-hidden="true" className="h-6 w-6 shrink-0 text-pine" strokeWidth={1.4} />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-medium">{title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{note}</span>
              </span>
              <FiArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted group-hover:text-pine" />
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
