import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiShoppingBag } from 'react-icons/fi';
import { FieldContours } from '../Illustrations';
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
            <p className="my-5 text-sm leading-relaxed text-muted">Your trail essentials, all in one place. Review your selection before checkout.</p>
            <CartItems compact />
            <div className="sticky bottom-0 mt-5 border-t border-line bg-white py-5">
              <div className="mb-4 flex justify-between font-semibold">
                <span>Subtotal</span>
                <span className="font-display text-xl text-pine">{formatMoney(subtotal)}</span>
              </div>
              <Link
                to="/cart"
                className="button-primary w-full"
                onClick={() => setOpen(false)}
              >
                View Full Bag
              </Link>
              <button
                className="mt-2 min-h-11 w-full text-sm font-medium text-muted hover:text-ink"
                onClick={() => setOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center py-12 text-center">
            <FieldContours className="w-52" />
            <p className="font-display text-lg font-medium">Leave room for the journey.</p>
            <p className="mt-1 text-sm text-muted">Your bag is empty.</p>
            <Link to="/shop" className="quiet-link mt-6" onClick={() => setOpen(false)}>
              Explore the collection ↗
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
