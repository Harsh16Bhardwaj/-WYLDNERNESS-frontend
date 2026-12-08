import { configureStore } from '@reduxjs/toolkit';
import auth from './slices/auth-slice';
import navigation from './slices/navigation-slice';
import products from './slices/products-slice';
import cart, { hydrateCart } from './slices/cart-slice';
import { loadCart, saveCart } from '../features/cart/storage';
import addresses from './slices/addresses-slice';
import orders from './slices/orders-slice';

// Credential submissions bypass Redux; only sanitized user data enters this store.
export const store = configureStore({
  reducer: {
    auth,
    navigation,
    products,
    cart,
    addresses,
    orders,
  },
  devTools: false,
});

// Restore the saved bag before React renders it.
const savedCart = loadCart();
store.dispatch(hydrateCart(savedCart));

// Save cart changes without writing again for unrelated Redux updates.
let persistedCart = '';
store.subscribe(() => {
  const { items, couponCode } = store.getState().cart;
  const next = JSON.stringify({
    items,
    couponCode,
  });

  if (next !== persistedCart) {
    persistedCart = next;
    saveCart({
      items,
      couponCode,
    });
  }
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;
