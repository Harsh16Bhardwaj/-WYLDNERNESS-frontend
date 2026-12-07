import { Outlet, useLocation } from 'react-router-dom';
import { Suspense, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { LandingFooter, MinimalFooter } from '../components/Footers';
import { CartProvider } from '../components/cart/CartDrawer';

export function RootLayout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:p-4">
          Skip to content
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          <Suspense
            fallback={
              <p className="px-6 py-16 text-sm text-muted" role="status">
                Finding the trail…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        {pathname === '/' ? <LandingFooter /> : <MinimalFooter />}
      </div>
    </CartProvider>
  );
}
