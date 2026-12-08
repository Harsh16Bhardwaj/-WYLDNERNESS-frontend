import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchCartQuote, invalidateQuote } from '../../redux/slices/cart-slice';

// Both purchase-review screens use the same debounced quote lifecycle.
export function useCartQuote() {
  const dispatch = useAppDispatch();
  const { revision, quote, items } = useAppSelector((state) => state.cart);
  const { user, sessionStatus, mutationStatus } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (!items.length || sessionStatus === 'unknown' || mutationStatus === 'loading') {
      return;
    }
    let abortRequest: (() => void) | undefined;
    const timer = setTimeout(() => {
      const request = dispatch(fetchCartQuote());
      abortRequest = () => request.abort();
    }, 250);
    return () => {
      clearTimeout(timer);
      abortRequest?.();
    };
  }, [dispatch, revision, items.length, user?.id, sessionStatus, mutationStatus]);

  useEffect(() => {
    if (!quote) {
      return;
    }
    const timer = setTimeout(
      () => dispatch(invalidateQuote()),
      Math.max(0, Date.parse(quote.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [dispatch, quote]);
}
