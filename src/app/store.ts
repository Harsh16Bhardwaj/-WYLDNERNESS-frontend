import { configureStore } from '@reduxjs/toolkit';
import auth from '../features/auth/auth-slice';
import navigation from '../features/navigation/navigation-slice';
import products from '../features/products/products-slice';
import cart, { hydrateCart } from '../features/cart/cart-slice';
import { loadCart, saveCart } from '../features/cart/storage';
import addresses from '../features/addresses/addresses-slice';
import orders from '../features/orders/orders-slice';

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

store.dispatch(hydrateCart(loadCart()));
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
