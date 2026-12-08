import { Outlet, Link } from 'react-router-dom';

// Sign-in pages stand alone: one screen, no store navigation, and only the form scrolls
// on very short displays.
export function AuthLayout() {
  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <aside className="relative hidden w-[46%] overflow-hidden bg-pine text-white lg:block">
        <img
          src="/editorial/camp.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
        <div className="absolute inset-0 bg-linear-to-t from-ink/70 via-ink/10 to-ink/30" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <Link to="/" className="flex items-center gap-3">
            <img src="/brand/icon-flat.svg" alt="" className="h-9 w-10" />
            <span className="font-display text-lg font-extrabold tracking-tight">WYLDERNESS</span>
          </Link>
          <div className="mb-8">
            <p className="label-mono text-white/80">Wilderness, considered.</p>
            <h2 className="mt-4 font-display text-5xl font-medium leading-[1.05] xl:text-6xl">
              The long way
              <br />
              starts here.
            </h2>
            <p className="mt-4 text-sm text-white/85">New here? Use FIRSTTRAIL for 15% off your first order.</p>
          </div>
        </div>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Link to="/" className="flex items-center gap-2 px-6 pt-6 lg:hidden">
          <img src="/brand/icon-flat.svg" alt="" className="h-7 w-8 brightness-0" />
          <span className="font-display text-lg font-extrabold tracking-tight">WYLDERNESS</span>
        </Link>
        <div className="m-auto w-full max-w-md px-6 py-8">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
