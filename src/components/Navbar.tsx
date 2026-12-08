import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiArrowUpRight, FiChevronDown, FiMenu, FiUser, FiX, FiShoppingBag } from 'react-icons/fi';
import { ShopSearch } from './shop/ShopControls';
import { RidgeMark } from './Illustrations';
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
  const navigate = useNavigate();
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

  // The header search drives the shop URL. Elsewhere it waits for Enter instead of
  // navigating away while the visitor is still typing.
  const onShop = location.pathname.startsWith('/shop');
  const query = onShop ? (new URLSearchParams(location.search).get('q') ?? '') : '';
  const commitSearch = useCallback(
    (value: string, replace = false) => {
      if (!onShop && replace) {
        return;
      }

      const next = new URLSearchParams(onShop ? location.search : '');

      if (value.trim()) {
        next.set('q', value.trim());
      } else {
        next.delete('q');
      }

      const path = onShop ? location.pathname : '/shop';
      const target = `${path}${next.size ? `?${next}` : ''}`;
      if (target !== `${location.pathname}${location.search}`) {
        navigate(target, { replace });
      }
    },
    [onShop, location.pathname, location.search, navigate],
  );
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
  const featured = navigation.groups
    .map((group) => group.categories[0]?.products[0])
    .filter((product) => product !== undefined);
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
      className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur"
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
      <div className="mx-auto flex min-h-18 max-w-screen-2xl items-center gap-4 px-4 lg:gap-7 lg:px-10">
        <Link to="/" aria-label="WYLDERNESS home" className="mr-auto flex items-center gap-2.5">
          <RidgeMark className="h-7 w-8" strokeWidth={9} />
          <span className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
            WYLDERNESS
          </span>
        </Link>
        {!onShop && (
          <div
            className="hidden min-w-0 flex-1 md:block md:max-w-md xl:max-w-xl"
            onMouseEnter={() => setOpen(false)}
          >
            <ShopSearch query={query} commit={commitSearch} live={false} />
          </div>
        )}
        <nav
          aria-label="Main navigation"
          className="hidden items-center text-sm font-medium md:flex"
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
              className="p-1.5"
              aria-label={open ? 'Close Shop Gear menu' : 'Open Shop Gear menu'}
              aria-expanded={open}
              aria-controls="shop-mega-menu"
              onClick={() => setOpen(!open)}
            >
              <FiChevronDown
                aria-hidden="true"
                className={`transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </nav>
        <button
          onClick={openCart}
          aria-label={`Open bag, ${cartCount} items`}
          className="flex min-h-11 items-center gap-1.5 text-sm font-medium"
        >
          <FiShoppingBag size={19} aria-hidden="true" />
          <span aria-live="polite">{cartCount}</span>
        </button>
        {user ? (
          <Link
            to="/account/profile"
            aria-label="Your account"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-paper font-display text-sm font-bold uppercase text-pine ring-2 ring-pine ring-offset-2 ring-offset-canvas"
          >
            {user.firstName.charAt(0)}
          </Link>
        ) : (
          <Link to="/login" className="flex min-h-11 items-center gap-2 text-sm font-medium">
            <FiUser size={19} aria-hidden="true" className="sm:hidden" />
            <span className="hidden sm:inline">Sign in</span>
            <span className="sr-only sm:hidden">Sign in</span>
          </Link>
        )}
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
      {!onShop && (
        <div className="px-4 pb-3 md:hidden">
          <ShopSearch query={query} commit={commitSearch} live={false} />
        </div>
      )}
      {open && (
        <div
          id="shop-mega-menu"
          ref={panel}
          className="mega-menu absolute inset-x-0 top-full hidden border-b border-line bg-canvas shadow-[0_18px_40px_-24px_rgba(23,36,29,0.35)] md:block"
          onMouseEnter={cancelClose}
        >
          {navigation.status !== 'succeeded' ? (
            error
          ) : (
            <nav
              aria-label="Shop Gear collections"
              className="mx-auto grid max-w-screen-2xl grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.3fr)] px-8 py-10 lg:px-12"
            >
              {navigation.groups.map((group, index) => (
                <div key={group.id} className={index ? 'border-l border-line pl-8 pr-6' : 'pr-6'}>
                  <p className="label-mono mb-4">
                    0{index + 1} / {group.name}
                  </p>
                  <ul className="space-y-0.5">
                    {group.categories.map((category) => (
                      <li key={category.id}>
                        <Link
                          to={`/shop/${group.id}/${category.slug}`}
                          aria-label={`Shop ${category.name}`}
                          className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 -mx-2 font-display text-[15px] hover:bg-accent-light hover:text-pine"
                        >
                          {category.name}
                          <span className="text-xs text-muted">{category.products.length}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={`/shop/${group.id}`}
                    className="mt-5 inline-flex items-center gap-1.5 border-b border-ink pb-1 text-xs font-medium"
                  >
                    All {group.name.toLowerCase()} <FiArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
              ))}
              <div className="ml-4 grid grid-cols-[1fr_1fr] gap-5 border-l border-line pl-8">
                <Link to="/shop" className="group relative overflow-hidden rounded-md">
                  <img
                    src="/editorial/mountains.jpg"
                    alt=""
                    className="h-full min-h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-linear-to-t from-ink/70 to-transparent" />
                  <span className="absolute bottom-3 left-3 text-sm font-medium text-white">
                    All gear ↗
                  </span>
                </Link>
                <div>
                  <p className="label-mono mb-4">Featured</p>
                  <ul className="space-y-3">
                    {featured.map((product) => (
                      <li key={product.id}>
                        <Link
                          to={`/product/${product.slug}`}
                          className="block text-sm hover:text-pine"
                        >
                          <span className="block font-medium">{product.name}</span>
                          <span className="text-xs text-muted">
                            From {formatMoney(product.startingPriceMinor)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </nav>
          )}
        </div>
      )}
      {mobile && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="max-h-[75dvh] overflow-y-auto border-t border-line px-5 py-5 md:hidden"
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
        </nav>
      )}
    </header>
  );
}
