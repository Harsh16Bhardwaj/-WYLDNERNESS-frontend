import { Link } from 'react-router-dom';

const phone = import.meta.env.VITE_SUPPORT_PHONE as string | undefined;
const email = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;

function ContactLinks() {
  return (
    <div className="flex flex-wrap items-center gap-5 text-sm">
      <Link to="/help" className="underline underline-offset-4">
        Help & Contact
      </Link>
      {phone && <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`}>{phone}</a>}
      {email && <a href={`mailto:${email}`}>Contact us</a>}
    </div>
  );
}

export function MinimalFooter() {
  return (
    <footer className="border-t border-line bg-canvas px-6 py-7">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-5">
        <div>
          <Link to="/" className="font-display text-lg font-bold tracking-tight">
            WYLDERNESS
          </Link>
          <p className="mt-2 text-xs text-muted">
            © {new Date().getFullYear()} WYLDERNESS · Wilderness, considered.
          </p>
        </div>
        <ContactLinks />
      </div>
    </footer>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-canvas">
      <section className="relative mx-3 my-6 overflow-hidden bg-paper sm:mx-6">
        <img
          src="/editorial/mountains.jpg"
          alt="Wide alpine country beneath snow-covered peaks"
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-ink/60" />
        <div className="relative z-10 px-7 pb-6 pt-16 text-white sm:px-12 sm:pt-20">
          <p className="mb-5 text-sm">Wilderness, considered.</p>
          <h2 className="max-w-lg font-display text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Good gear.
            <br />
            Better stories.
          </h2>
          <p className="mb-7 mt-5 text-base">See you out there.</p>
          <Link
            to="/shop"
            className="inline-flex min-h-12 items-center bg-canvas px-6 py-3 text-sm font-semibold text-ink"
          >
            Explore Gear
          </Link>
          <p className="footer-wordmark mt-16 font-display font-extrabold" aria-hidden="true">
            WYLDERNESS
          </p>
        </div>
      </section>
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-5 px-6 py-6">
        <p className="text-xs text-muted">
          © {new Date().getFullYear()} WYLDERNESS · Fictional assessment store.
        </p>
        <ContactLinks />
      </div>
    </footer>
  );
}
