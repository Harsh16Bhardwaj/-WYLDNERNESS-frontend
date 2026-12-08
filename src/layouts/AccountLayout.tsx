import { NavLink, Outlet, Link } from 'react-router-dom';

export function AccountLayout() {
  const active = ({ isActive }: { isActive: boolean }) =>
    `block whitespace-nowrap rounded-md px-4 py-2.5 text-sm ${isActive ? 'bg-pine font-semibold text-white' : 'text-muted hover:bg-accent-light hover:text-ink'}`;

  return (
    <div className="account-shell">
      <aside>
        <p className="mb-4 hidden px-4 font-display text-lg font-bold md:block">Your account</p>
        <nav
          aria-label="Account navigation"
          className="mb-8 flex gap-1 overflow-x-auto md:mb-0 md:flex-col"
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
          to="/shop"
          className="ml-4 hidden text-sm text-muted underline md:inline-block md:mt-8"
        >
          Back to the shop
        </Link>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
