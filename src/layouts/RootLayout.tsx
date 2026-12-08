import { Outlet, useLocation } from 'react-router-dom';
import { Suspense, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footers';
import { CartProvider } from '../components/cart/CartDrawer';
import { LoadingState } from '../components/PageState';

const authPages = /^\/(login|register|forgot-password|reset-password)$/;
// These pages fit one screen without the footer; long content scrolls inside them.
const singleScreenPages = /^\/(cart|checkout|onboarding)$/;

export function RootLayout() {
  const { pathname, hash } = useLocation();
  const authPage = authPages.test(pathname);
  const singleScreen = singleScreenPages.test(pathname);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  const page = (
    <Suspense fallback={<LoadingState label="Finding the trail…" />}>
      <Outlet />
    </Suspense>
  );

  return (
    <CartProvider>
      {authPage ? (
        <main id="main-content">{page}</main>
      ) : (
        <div className={`flex flex-col ${singleScreen ? 'h-dvh overflow-hidden' : 'min-h-screen'}`}>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:p-4">
            Skip to content
          </a>
          <Navbar />
          <main
            id="main-content"
            className={`min-w-0 flex-1 ${singleScreen ? 'min-h-0' : ''} ${pathname === '/onboarding' ? 'overflow-y-auto' : ''}`}
          >
            {page}
          </main>
          {/* The footer closes only the landing and product pages. */}
          {(pathname === '/' || pathname.startsWith('/product/')) && <Footer />}
        </div>
      )}
    </CartProvider>
  );
}
