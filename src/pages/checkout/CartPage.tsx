import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { useAppSelector } from '../../redux/hooks';
import { selectCanCheckout, selectCartItemCount } from '../../redux/slices/cart-slice';
import { CartItems } from '../../components/cart/CartItems';
import { CartSummary } from '../../components/cart/CartSummary';
import { CouponDrawer } from '../../components/cart/CouponDrawer';
import { CartSuggestions } from '../../components/cart/CartSuggestions';
import { PageState } from '../../components/PageState';
import { formatMoney } from '../../lib/currency';

// The page fills the viewport: the item list and summary scroll in their own panels.
export function CartPage() {
  const [offersOpen, setOffersOpen] = useState(false);
  const count = useAppSelector(selectCartItemCount);
  const ready = useAppSelector(selectCanCheckout);
  const quote = useAppSelector((state) => state.cart.quote);
  const navigate = useNavigate();

  if (!count) {
    return (
      <div className="h-full overflow-y-auto">
        <PageState
          state="empty"
          title="Leave room for the journey."
          message="Your bag is empty. Start with something that takes you outside."
          action={{ to: '/shop', label: 'Explore the collection' }}
        >
          <button className="mt-4 text-xs text-muted underline" onClick={() => setOffersOpen(true)}>
            See current offers
          </button>
        </PageState>
        <CouponDrawer open={offersOpen} close={() => setOffersOpen(false)} />
      </div>
    );
  }

  return (
    <section className="mx-auto flex h-full max-w-7xl flex-col px-4 pt-5 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-medium">
          Your bag{' '}
          <span className="text-base font-medium text-muted">
            ({count} {count === 1 ? 'item' : 'items'})
          </span>
        </h1>
        <Link to="/shop" className="flex items-center gap-2 text-sm font-medium text-pine">
          <FiArrowLeft aria-hidden="true" />
          Continue Shopping
        </Link>
      </div>
      <div className="grid min-h-0 flex-1 gap-6 md:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-h-0 overflow-y-auto pb-4 pr-1">
          <CartItems />
          <CartSuggestions />
        </div>
        <aside className="hidden min-h-0 flex-col pb-4 md:flex">
          <CartSummary
            action={
              <button
                disabled={!ready}
                className="button-primary min-h-12 w-full"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout <FiArrowRight aria-hidden="true" />
              </button>
            }
          />
        </aside>
      </div>
      <div className="-mx-4 border-t border-line bg-canvas px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:hidden">
        <details className="mb-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Offers & price breakdown
          </summary>
          <div className="mt-3 max-h-[45dvh] overflow-y-auto">
            <CartSummary />
          </div>
        </details>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted">Total payable</p>
            <strong className="font-display text-lg text-deal">
              {quote ? formatMoney(quote.payableMinor) : 'Updating…'}
            </strong>
          </div>
          <button
            className="button-primary"
            disabled={!ready}
            onClick={() => navigate('/checkout')}
          >
            Checkout <FiArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
