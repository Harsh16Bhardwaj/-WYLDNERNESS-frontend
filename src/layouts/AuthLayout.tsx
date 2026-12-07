import { Outlet, Link } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <aside className="auth-photo">
        <img
          src="/editorial/camp.jpg"
          alt="A quiet campsite beneath a star-filled forest sky"
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
        <div className="absolute inset-x-10 bottom-12 z-10 text-white lg:inset-x-12">
          <div className="flex items-center gap-3">
            <img src="/brand/icon-flat.svg" alt="" className="h-9 w-10" />
            <span className="font-display text-xl font-bold tracking-tight">WYLDERNESS</span>
          </div>
          <h2 className="campaign-heading my-6 text-6xl lg:text-7xl">
            A little closer
            <br />
            to the outside.
          </h2>
          <p className="max-w-xs text-base leading-relaxed text-white">
            Your next escape starts with a little curiosity. Make room for a life outside.
          </p>
          <p className="mt-8 text-sm text-white">Wilderness, considered.</p>
        </div>
      </aside>
      <section className="auth-form">
        <Link to="/" className="text-link mb-8 inline-block">
          Back to WYLDERNESS
        </Link>
        <Outlet />
      </section>
    </div>
  );
}
