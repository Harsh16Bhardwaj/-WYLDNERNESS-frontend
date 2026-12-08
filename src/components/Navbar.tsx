import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiChevronDown, FiMenu, FiUser, FiX, FiShoppingBag } from 'react-icons/fi';
import { selectCartItemCount } from '../redux/slices/cart-slice';
import { useCartDrawer } from './cart/CartDrawer';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { fetchNavigation } from '../redux/slices/navigation-slice';
import { formatMoney } from '../lib/currency';

export function Navbar() {
  const cartCount = useAppSelector(selectCartItemCount);
  const { openCart } = useCartDrawer();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const navigation = useAppSelector((state) => state.navigation);
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const header = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shopLink = useRef<HTMLAnchorElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
  };
  useEffect(() => {
    void dispatch(fetchNavigation());
  }, [dispatch]);
  useEffect(() => {
    setOpen(false);
    setMobile(false);
  }, [location.key]);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) {
        setOpen(false);
        setMobile(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (open || mobile)) {
        setOpen(false);
        setMobile(false);
        if (mobile) {
          mobileToggle.current?.focus();
        } else {
          shopLink.current?.focus();
        }
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);

    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      cancelClose();
    };
  }, [open, mobile]);
  const error = (
    <div className="p-6 text-sm">
      <p className="mb-3 text-muted">{navigation.error ?? 'Loading the collection…'}</p>
      {navigation.status === 'failed' && (
        <button
          className="text-link"
          onClick={() => {
            void dispatch(fetchNavigation());
          }}
        >
          Try again
        </button>
      )}
    </div>
  );

  return (
    <header
      ref={header}
      className="relative z-40 border-b border-line bg-canvas"
      onMouseLeave={() => {
        cancelClose();
        closeTimer.current = setTimeout(() => setOpen(false), 180);
      }}
      onMouseEnter={cancelClose}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div className="bg-ink px-5 py-2 text-center text-xs text-white">
        <div className="mx-auto flex max-w-screen-2xl justify-center sm:justify-between">
          <span>Wilderness, considered.</span>
          <span className="hidden sm:block">
            Fictional launch edit · 10–15% off reference prices
          </span>
        </div>
      </div>
      <div className="mx-auto flex min-h-24 max-w-screen-2xl items-center justify-between gap-5 px-5 lg:px-10">
        <Link to="/" aria-label="WYLDERNESS home" className="flex items-center gap-2">
          <img src="/brand/icon-flat.svg" alt="" className="h-9 w-10 brightness-0" />
          <span className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">
            WYLDERNESS
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-9 font-display text-sm font-semibold md:flex"
        >
          <div
            className="flex items-center"
            onMouseEnter={() => {
              cancelClose();
              setOpen(true);
            }}
          >
            <Link
              ref={shopLink}
              to="/shop"
              className="py-5"
              aria-haspopup="true"
              aria-expanded={open}
              aria-controls="shop-mega-menu"
              onClick={() => setOpen(false)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setOpen(true);
                  requestAnimationFrame(() => panel.current?.querySelector('a')?.focus());
                }
              }}
            >
              Shop Gear
            </Link>
            <button
              className="p-2"
              aria-label={open ? 'Close Shop Gear menu' : 'Open Shop Gear menu'}
              aria-expanded={open}
              aria-controls="shop-mega-menu"
              onClick={() => setOpen(!open)}
            >
              <FiChevronDown aria-hidden="true" />
            </button>
          </div>
          <Link to="/#offers" className="py-5" onMouseEnter={() => setOpen(false)}>
            Launch offers
          </Link>
          <Link to="/checklist" className="py-5" onMouseEnter={() => setOpen(false)}>
            Packing list
          </Link>
          <Link to="/#our-approach" className="py-5" onMouseEnter={() => setOpen(false)}>
            Our approach
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <button
            onClick={openCart}
            aria-label={`Open bag, ${cartCount} items`}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            <FiShoppingBag size={21} />
            <span aria-live="polite">{cartCount}</span>
          </button>
          <Link
            to={user ? '/account/profile' : '/login'}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            <FiUser size={21} aria-hidden="true" />
            <span className="hidden sm:inline">{user ? 'My account' : 'Sign in'}</span>
            <span className="sr-only sm:hidden">Account</span>
          </Link>
          <button
            ref={mobileToggle}
            className="min-h-11 md:hidden"
            aria-label={mobile ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobile}
            aria-controls="mobile-navigation"
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <FiX size={23} /> : <FiMenu size={23} />}
          </button>
        </div>
      </div>
      {open && (
        <div
          id="shop-mega-menu"
          ref={panel}
          className="mega-menu absolute inset-x-0 top-full hidden border-b border-line bg-canvas shadow-lg md:block"
          onMouseEnter={cancelClose}
        >
          {navigation.status !== 'succeeded' ? (
            error
          ) : (
            <nav
              aria-label="Shop Gear collections"
              className="mx-auto grid max-h-128 max-w-screen-2xl grid-cols-3 gap-8 overflow-y-auto px-8 py-7 lg:px-12"
            >
              {navigation.groups.map((group) => (
                <div key={group.id}>
                  <Link
                    to={`/shop/${group.id}`}
                    className="mb-3 block border-b border-line pb-3 font-display text-lg font-bold"
                  >
                    {group.name}
                  </Link>
                  <div className="space-y-2">
                    {group.categories.map((category) => (
                      <section
                        key={category.id}
                        className="group relative px-3 py-2 hover:bg-accent-light focus-within:bg-accent-light"
                      >
                        <Link
                          to={`/shop/${group.id}/${category.slug}`}
                          aria-label={`Shop ${category.name}`}
                          className="absolute inset-0"
                        />
                        <h3 className="pointer-events-none relative mb-2 text-sm font-semibold group-hover:text-accent group-focus-within:text-accent">
                          {category.name}
                        </h3>
                        <ul className="pointer-events-none relative space-y-2">
                          {category.products.map((product) => (
                            <li key={product.id}>
                              <Link
                                to={`/product/${product.slug}`}
                                className="pointer-events-auto relative flex justify-between gap-3 text-sm text-muted hover:text-ink focus-visible:text-ink"
                              >
                                <span>{product.name}</span>
                                <span className="shrink-0 text-xs">
                                  {formatMoney(product.startingPriceMinor)}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          )}
        </div>
      )}
      {mobile && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="max-h-128 overflow-y-auto border-t border-line px-5 py-5 md:hidden"
        >
          <Link to="/shop" className="mb-4 block text-lg font-semibold">
            All Gear
          </Link>
          {navigation.status !== 'succeeded'
            ? error
            : navigation.groups.map((group) => (
                <details key={group.id} className="border-t border-line py-3">
                  <summary className="cursor-pointer font-display font-semibold">
                    {group.name}
                  </summary>
                  <Link to={`/shop/${group.id}`} className="my-3 block pl-3 text-sm">
                    Explore all {group.name.toLowerCase()}
                  </Link>
                  {group.categories.map((category) => (
                    <details key={category.id} className="ml-3 border-t border-line py-3">
                      <summary className="cursor-pointer text-sm font-medium">
                        {category.name}
                      </summary>
                      <Link
                        to={`/shop/${group.id}/${category.slug}`}
                        className="my-3 block pl-3 text-sm underline"
                      >
                        All {category.name}
                      </Link>
                      {category.products.map((product) => (
                        <Link
                          key={product.id}
                          to={`/product/${product.slug}`}
                          className="flex justify-between gap-3 py-2 pl-3 text-sm text-muted"
                        >
                          <span>{product.name}</span>
                          <span>{formatMoney(product.startingPriceMinor)}</span>
                        </Link>
                      ))}
                    </details>
                  ))}
                </details>
              ))}
          <Link to="/#offers" className="block border-t border-line py-4">
            Launch offers
          </Link>
          <Link to="/checklist" className="block border-t border-line py-4">
            Packing list
          </Link>
        </nav>
      )}
    </header>
  );
}
