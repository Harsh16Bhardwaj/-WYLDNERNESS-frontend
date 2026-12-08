import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiShoppingBag } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import {
  invalidateQuote,
  selectCartItemCount,
  selectCartSubtotal,
} from '../../redux/slices/cart-slice';
import { useCartQuote } from '../../features/cart/useCartQuote';
import { formatMoney } from '../../lib/currency';
import { Modal } from '../Modal';
import { CartItems } from './CartItems';

const CartContext = createContext({ openCart: () => {} });
export const useCartDrawer = () => useContext(CartContext);

export function CartProvider({ children }: { children: ReactNode }) {
  useCartQuote();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const count = useAppSelector(selectCartItemCount);
  const subtotal = useAppSelector(selectCartSubtotal);
  const { pathname } = useLocation();
  const hideBar =
    /^\/(cart|checkout|login|register|forgot-password|reset-password|onboarding|order-success)(\/|$)/.test(
      pathname,
    );

  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (pathname === '/cart' || pathname === '/checkout') {
      dispatch(invalidateQuote());
    }
  }, [dispatch, pathname]);

  return (
    <CartContext.Provider value={{ openCart: () => setOpen(true) }}>
      <div className={count && !hideBar ? 'mobile-cart-space' : ''}>{children}</div>
      <Modal
        open={open}
        close={() => setOpen(false)}
        title={`Your bag (${count})`}
        className="cart-drawer"
      >
        {count ? (
          <>
            <CartItems compact />
            <div className="sticky bottom-0 border-t border-line bg-canvas py-5">
              <div className="mb-1 flex justify-between font-semibold">
                <span>Merchandise subtotal</span>
                <span className="text-pine">{formatMoney(subtotal)}</span>
              </div>
              <p className="mb-5 text-xs text-muted">
                Current prices, offers and delivery are checked in your full bag.
              </p>
              <Link
                to="/cart"
                className="button-primary block text-center"
                onClick={() => setOpen(false)}
              >
                View Full Bag
              </Link>
              <button
                className="mt-4 min-h-11 w-full text-sm underline"
                onClick={() => setOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          </>
        ) : (
          <div className="py-16 text-center">
            <FiShoppingBag className="mx-auto mb-5" size={40} />
            <p>Your bag is ready for a little adventure.</p>
            <Link
              to="/shop"
              className="button-primary mt-7 inline-block"
              onClick={() => setOpen(false)}
            >
              Explore gear
            </Link>
          </div>
        )}
      </Modal>
      {count > 0 && !hideBar && (
        <button
          onClick={() => setOpen(true)}
          className="floating-cart-bar md:hidden"
          aria-label={`View bag, ${count} items, ${formatMoney(subtotal)}`}
        >
          <FiShoppingBag size={22} />
          <span className="text-left">
            <span className="block text-xs">
              {count} {count === 1 ? 'item' : 'items'}
            </span>
            <strong>{formatMoney(subtotal)}</strong>
          </span>
          <span className="ml-auto text-sm font-semibold">View Bag →</span>
        </button>
      )}
    </CartContext.Provider>
  );
}
