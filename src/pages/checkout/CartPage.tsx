import { Link, useNavigate } from 'react-router-dom';
import { FiShoppingBag, FiArrowLeft } from 'react-icons/fi';
import { useAppSelector } from '../../redux/hooks';
import { selectCanCheckout, selectCartItemCount } from '../../redux/slices/cart-slice';
import { CartItems } from '../../components/cart/CartItems';
import { CartSummary } from '../../components/cart/CartSummary';
import { formatMoney } from '../../lib/currency';
import { useState } from 'react';
import { CouponDrawer } from '../../components/cart/CouponDrawer';

export function CartPage() {
  const [offersOpen, setOffersOpen] = useState(false);
  const count = useAppSelector(selectCartItemCount);
  const ready = useAppSelector(selectCanCheckout);
  const quote = useAppSelector((state) => state.cart.quote);
  const navigate = useNavigate();

  if (!count) {
    return (
      <section className="mx-auto max-w-xl px-5 py-24 text-center">
        <FiShoppingBag size={48} className="mx-auto mb-7 text-pine" />
        <h1 className="font-display text-3xl font-bold">Room for your next adventure.</h1>
        <p className="my-5 text-muted">
          A few considered essentials. A world of possibilities.
        </p>
        <Link to="/shop" className="button-primary inline-block">
          Explore gear
        </Link>
        <button
          className="mt-5 block min-h-11 w-full text-sm underline"
          onClick={() => setOffersOpen(true)}
        >
          Explore promotional offers
        </button>
        <CouponDrawer open={offersOpen} close={() => setOffersOpen(false)} />
      </section>
    );
  }

  return (
    <section className="commerce-shell pb-32 md:pb-12">
      <p className="eyebrow text-muted">YOUR NEXT OUTSIDE / THE BAG</p>
      <h1 className="mb-2 mt-4 font-display text-4xl font-bold">Ready when you are.</h1>
      <p className="mb-8 text-sm text-muted">
        {count} {count === 1 ? 'piece' : 'pieces'} of your next expedition. Adding gear does
        not reserve stock.
      </p>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div>
          <CartItems />
          <Link to="/shop" className="mt-6 inline-flex items-center gap-2 text-sm underline">
            <FiArrowLeft />
            Continue Shopping
          </Link>
        </div>
        <aside className="lg:sticky lg:top-6">
          <div className="hidden md:block">
            <CartSummary />
          </div>
          <details open className="md:hidden">
            <summary className="mb-4 cursor-pointer font-semibold">
              Offers & price breakdown
            </summary>
            <CartSummary />
          </details>
          <button
            disabled={!ready}
            className="button-primary mt-5 hidden w-full md:block"
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout →
          </button>
        </aside>
      </div>
      <div className="commerce-bottom-bar md:hidden">
        <div>
          <p className="text-xs text-muted">Total payable</p>
          <strong className="text-pine">
            {quote ? formatMoney(quote.payableMinor) : 'Updating…'}
          </strong>
        </div>
        <button
          className="button-primary"
          disabled={!ready}
          onClick={() => navigate('/checkout')}
        >
          Checkout →
        </button>
      </div>
    </section>
  );
}
