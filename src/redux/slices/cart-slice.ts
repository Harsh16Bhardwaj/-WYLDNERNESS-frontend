import { createAsyncThunk, createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import { apiRequest, toApiError } from '../../lib/api-client';
import {
  beginAuth,
  fetchSession,
  logout,
  sessionReceived,
  type AuthState,
} from './auth-slice';
import type { CartItem, CartQuote, CartState } from '../../features/cart/types';

export const initialCartState: CartState = {
  items: [],
  couponCode: null,
  revision: 0,
  quote: null,
  quoteStatus: 'idle',
  quoteError: null,
  quoteRequestId: null,
  quotedRevision: null,
};

// Editing the bag or changing identity invalidates every previously requested quote.
function invalidate(state: CartState) {
  state.revision += 1;
  state.quote = null;
  state.quoteStatus = 'idle';
  state.quoteError = null;
  state.quoteRequestId = null;
  state.quotedRevision = null;
}

export const fetchCartQuote = createAsyncThunk<
  {
    quote: CartQuote;
    revision: number;
  },
  void,
  {
    state: {
      cart: CartState;
      auth: AuthState;
    };
    rejectValue: string;
  }
>('cart/quote', async (input, { getState, signal, rejectWithValue }) => {
  const { cart } = getState();
  const revision = cart.revision;

  try {
    const quote = await apiRequest<CartQuote>('/cart/quote', {
      method: 'POST',
      signal,
      body: JSON.stringify({
        items: cart.items.map(({ variantId, quantity }) => ({
          variantId,
          quantity,
        })),
        ...(cart.couponCode ? { couponCode: cart.couponCode } : {}),
      }),
    });

    return {
      quote,
      revision,
    };
  } catch (error) {
    return rejectWithValue(toApiError(error).message);
  }
});

const slice = createSlice({
  name: 'cart',
  initialState: initialCartState,
  reducers: {
    addItem(state, action: PayloadAction<CartItem>) {
      const item = action.payload;
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.maxOrderQuantity < 1) {
        return;
      }
      const existing = state.items.find((line) => line.variantId === item.variantId);
      if (existing) {
        if (existing.quantity < item.maxOrderQuantity) {
          existing.quantity = Math.min(
            existing.quantity + item.quantity,
            item.maxOrderQuantity,
          );
        }
        existing.maxOrderQuantity = item.maxOrderQuantity;
      } else {
        state.items.push({
          ...item,
          quantity: Math.min(item.quantity, item.maxOrderQuantity),
        });
      }
      invalidate(state);
    },
    removeItem(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.variantId !== action.payload);
      invalidate(state);
    },
    setQuantity(
      state,
      action: PayloadAction<{
        variantId: string;
        quantity: number;
      }>,
    ) {
      const item = state.items.find((item) => item.variantId === action.payload.variantId);
      const quantity = action.payload.quantity;
      if (!item || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
        return;
      }
      const currentLimit =
        state.quote?.items.find((line) => line.variantId === item.variantId)
          ?.maxOrderQuantity ?? item.maxOrderQuantity;
      if (quantity > item.quantity && quantity > currentLimit) {
        return;
      }
      item.quantity = quantity;
      invalidate(state);
    },
    clearCart(state) {
      state.items = [];
      state.couponCode = null;
      invalidate(state);
    },
    removePurchasedItems(
      state,
      action: PayloadAction<
        {
          variantId: string;
          quantity: number;
        }[]
      >,
    ) {
      for (const purchased of action.payload) {
        const item = state.items.find((item) => item.variantId === purchased.variantId);
        if (item) {
          item.quantity = Math.max(0, item.quantity - purchased.quantity);
        }
      }
      state.items = state.items.filter((item) => item.quantity > 0);
      state.couponCode = null;
      invalidate(state);
    },
    setCoupon(state, action: PayloadAction<string>) {
      state.couponCode = action.payload.trim().toUpperCase();
      invalidate(state);
    },
    removeCoupon(state) {
      state.couponCode = null;
      invalidate(state);
    },
    hydrateCart(
      state,
      action: PayloadAction<{
        items: CartItem[];
        couponCode: string | null;
      }>,
    ) {
      state.items = action.payload.items;
      state.couponCode = action.payload.couponCode;
      invalidate(state);
    },
    acceptQuotePrices(state) {
      for (const item of state.items) {
        const current = state.quote?.items.find((line) => line.variantId === item.variantId);
        if (current) {
          item.priceMinor = current.unitPriceMinor;
          item.compareAtPriceMinor = current.originalUnitPriceMinor;
          item.maxOrderQuantity = current.maxOrderQuantity;
        }
      }
      invalidate(state);
    },
    invalidateQuote: invalidate,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCartQuote.pending, (state, action) => {
        state.quoteStatus = 'loading';
        state.quoteError = null;
        state.quoteRequestId = action.meta.requestId;
      })
      .addCase(fetchCartQuote.fulfilled, (state, action) => {
        if (
          state.quoteRequestId !== action.meta.requestId ||
          state.revision !== action.payload.revision
        ) {
          return;
        }
        state.quote = action.payload.quote;
        state.quoteStatus = 'succeeded';
        state.quotedRevision = action.payload.revision;
        state.quoteRequestId = null;
      })
      .addCase(fetchCartQuote.rejected, (state, action) => {
        if (state.quoteRequestId !== action.meta.requestId) {
          return;
        }
        state.quoteRequestId = null;
        state.quoteStatus = action.meta.aborted ? 'idle' : 'failed';
        state.quoteError = action.meta.aborted
          ? null
          : (action.payload ?? 'We could not update your bag.');
      })
      .addMatcher(
        isAnyOf(
          beginAuth,
          sessionReceived,
          logout.pending,
          logout.fulfilled,
          fetchSession.fulfilled,
        ),
        invalidate,
      );
  },
});

export const {
  addItem,
  removeItem,
  setQuantity,
  clearCart,
  removePurchasedItems,
  setCoupon,
  removeCoupon,
  hydrateCart,
  acceptQuotePrices,
  invalidateQuote,
} = slice.actions;
export default slice.reducer;

type CartRoot = {
  cart: CartState;
};
export const selectCartItems = (state: CartRoot) => state.cart.items;
export const selectCartItemCount = (state: CartRoot) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);
export const selectCartSubtotal = (state: CartRoot) =>
  state.cart.items.reduce((sum, item) => sum + item.priceMinor * item.quantity, 0);
export const selectCartOriginalTotal = (state: CartRoot) =>
  state.cart.items.reduce(
    (sum, item) => sum + (item.compareAtPriceMinor ?? item.priceMinor) * item.quantity,
    0,
  );
export const selectCartProductSavings = (state: CartRoot) =>
  selectCartOriginalTotal(state) - selectCartSubtotal(state);
export const selectCartIsEmpty = (state: CartRoot) => state.cart.items.length === 0;
export const selectCartQuote = (state: CartRoot) => state.cart.quote;
export const selectPricesChanged = (state: CartRoot) =>
  state.cart.items.some((item) => {
    const current = state.cart.quote?.items.find((line) => line.variantId === item.variantId);
    return (
      current &&
      (current.unitPriceMinor !== item.priceMinor ||
        current.originalUnitPriceMinor !== item.compareAtPriceMinor)
    );
  });
export const selectCanCheckout = (state: CartRoot) =>
  state.cart.quoteStatus === 'succeeded' &&
  state.cart.quotedRevision === state.cart.revision &&
  !!state.cart.quote?.canCheckout &&
  !selectPricesChanged(state);
