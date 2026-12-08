import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiCompass, FiFeather, FiSun } from 'react-icons/fi';
import { useAppSelector } from '../redux/hooks';
import { explorerOptions } from '../features/preferences/options';

const departments = {
  wear: {
    title: 'Ready for the changing landscape.',
    description: 'Technical layers and everyday trail companions.',
  },
  carry: {
    title: 'Take a little possibility.',
    description: 'Packs, shelter and the essentials for going further.',
  },
  dwell: {
    title: 'Make yourself at home outside.',
    description: 'Considered comforts for the moments between miles.',
  },
};

export function HomePage() {
  useEffect(() => {
    document.title = 'WYLDERNESS — Wilderness, considered.';
  }, []);
  const user = useAppSelector((state) => state.auth.user);

  return (
    <>
      <section className="campaign-hero relative mx-3 overflow-hidden bg-ink text-white sm:mx-6">
        <img
          src="/editorial/mountains.jpg"
          alt="An open alpine valley beneath snow-covered mountain peaks"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-7 py-12 sm:px-12 sm:py-16">
          <p className="mb-5 flex items-center gap-3 text-sm">
            <span className="h-px w-7 bg-white" />
            Wilderness, considered.
          </p>
          <h1 className="campaign-heading max-w-2xl text-7xl sm:text-8xl">
            Above the
            <br />
            Treeline.
          </h1>
          <p className="mb-7 mt-6 max-w-sm text-base leading-relaxed text-white">
            A different pace. A wider view.
            <br />
            Considered gear for wherever outside takes you.
          </p>
          <Link to="/shop" className="button-primary">
            Explore Gear
          </Link>
          <div className="mt-14 flex items-end justify-between gap-5 text-xs text-white">
            <span>WEAR / CARRY / DWELL</span>
            <span className="hidden text-right leading-relaxed sm:block">
              TAKE THE LONG WAY.
              <br />
              MAKE IT YOUR OWN.
            </span>
          </div>
        </div>
      </section>
      <div className="border-b border-line px-6 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-5 text-sm">
          {[
            {
              Icon: FiFeather,
              text: 'A little less to carry.',
            },
            {
              Icon: FiCompass,
              text: 'A little further to wander.',
            },
            {
              Icon: FiSun,
              text: 'A little more outside.',
            },
          ].map(({ Icon, text }) => (
            <span key={text} className="flex items-center gap-3">
              <Icon size={21} strokeWidth={1.5} aria-hidden="true" />
              {text}
            </span>
          ))}
        </div>
      </div>
      <section id="collection" className="mx-auto max-w-7xl px-6 py-14 sm:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="campaign-heading text-5xl">Three ways to get out there.</h2>
            <p className="mt-3 text-sm text-muted">
              Layers, essentials, and a little comfort along the way.
            </p>
          </div>
          <Link to="/shop" className="text-link">
            Explore all gear
          </Link>
        </div>
        <div className="grid gap-7 sm:grid-cols-3">
          {explorerOptions.collectionGroups.map((option) => {
            const group = option.values[0] as keyof typeof departments;
            const copy = departments[group];

            return (
              <article key={option.label}>
                <Link to={`/shop/${group}`} aria-label={`Explore ${option.label}`}>
                  <div className="relative bg-accent-light">
                    <img
                      src={option.image}
                      alt={`Representative WYLDERNESS ${option.label.toLowerCase()} equipment`}
                      className="aspect-square w-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute left-4 top-4 text-xs font-semibold tracking-wide">
                      {option.label}
                    </span>
                  </div>
                </Link>
                <h3 className="mt-5 text-lg font-semibold">{copy.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{copy.description}</p>
              </article>
            );
          })}
        </div>
      </section>
      <section
        id="offers"
        className="mx-auto max-w-7xl border-y border-line px-6 py-10 sm:px-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="mb-3 font-mono text-xs text-muted">A new chapter outside</p>
            <h2 className="font-display text-3xl font-bold">
              Considered gear. A little lighter.
            </h2>
            <p className="mt-3 text-sm text-muted">
              10–15% launch offers across the collection. Fictional demo reference pricing.
            </p>
          </div>
          <Link to="/shop" className="button-primary">
            Explore launch offers
          </Link>
        </div>
      </section>
      <section
        id="our-approach"
        className="mx-6 mb-14 grid bg-ink text-white md:grid-cols-2 sm:mx-10"
      >
        <img
          src="/editorial/camp.jpg"
          alt="Friends gathered around a campfire under the stars"
          className="h-80 w-full object-cover object-bottom md:h-full"
          loading="lazy"
        />
        <div className="flex flex-col items-start justify-center px-8 py-12 lg:px-14">
          <p className="mb-5 text-sm text-white">A life beyond the everyday.</p>
          <h2 className="campaign-heading text-5xl sm:text-6xl">
            Less in the way.
            <br />
            More in the moment.
          </h2>
          <p className="mb-7 mt-6 max-w-sm text-base leading-relaxed text-white">
            For the first light, the last mile, and the stories around the fire. Thoughtful
            things for a world worth getting out into.
          </p>
          <Link
            to={user ? '/account/profile' : '/register'}
            className="inline-flex min-h-12 items-center bg-paper px-6 py-3 text-sm font-semibold text-ink"
          >
            {user ? 'Your WYLDERNESS' : 'Start your next chapter'}
          </Link>
        </div>
      </section>
    </>
  );
}
