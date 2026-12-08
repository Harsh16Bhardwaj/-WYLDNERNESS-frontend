import { NavLink, Outlet, Link } from 'react-router-dom';

export function AccountLayout() {
  const active = ({ isActive }: { isActive: boolean }) =>
    `block whitespace-nowrap border-b-2 px-4 py-3 text-sm md:border-b-0 md:border-l-2 ${isActive ? 'border-ink bg-accent-light font-semibold text-ink' : 'border-transparent text-muted hover:text-ink'}`;

  return (
    <div className="account-shell">
      <aside>
        <p className="mb-5 px-4 text-sm font-semibold">Your account</p>
        <nav
          aria-label="Account navigation"
          className="mb-8 flex overflow-x-auto border-b border-line md:mb-0 md:flex-col md:border-b-0"
        >
          <NavLink to="/account/profile" className={active}>
            Profile
          </NavLink>
          <NavLink to="/account/preferences" className={active}>
            Explorer preferences
          </NavLink>
          <NavLink to="/account/orders" className={active} end>
            Orders
          </NavLink>
          <NavLink to="/account/addresses" className={active}>
            Addresses
          </NavLink>
        </nav>
        <Link
          to="/"
          className="ml-4 hidden text-sm text-muted underline md:inline-block md:mt-8"
        >
          Back to the outside
        </Link>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
