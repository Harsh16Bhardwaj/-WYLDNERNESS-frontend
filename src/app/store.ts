import { configureStore } from '@reduxjs/toolkit';
import auth from '../features/auth/auth-slice';
import navigation from '../features/navigation/navigation-slice';
import products from '../features/products/products-slice';

// Credential submissions bypass Redux; only sanitized user data enters this store.
export const store = configureStore({
  reducer: {
    auth,
    navigation,
    products,
  },
  devTools: false,
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;
