import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { apiRequest, ApiRequestError, toApiError, type ApiError } from '../../lib/api-client';
import {
  beginAuth,
  fetchSession,
  logout,
  sessionReceived,
  type AuthState,
} from './auth-slice';
import { invalidateQuote, removePurchasedItems } from './cart-slice';
import { invalidateProductStock } from './products-slice';
import type { Order, PlaceOrderRequest, TrackingResponse } from '../../features/orders/types';
import type { RequestStatus } from '../../features/products/types';

interface OrdersState {
  items: Order[];
  selectedOrder: Order | null;
  tracking: TrackingResponse | null;
  historyStatus: RequestStatus;
  orderStatus: RequestStatus;
  creationStatus: RequestStatus;
  trackingStatus: RequestStatus;
  advancing: boolean;
  error: ApiError | null;
  trackingError: string | null;
  historyRequestId: string | null;
  orderRequestId: string | null;
  creationRequestId: string | null;
  trackingRequestId: string | null;
}

const initialState: OrdersState = {
  items: [],
  selectedOrder: null,
  tracking: null,
  historyStatus: 'idle',
  orderStatus: 'idle',
  creationStatus: 'idle',
  trackingStatus: 'idle',
  advancing: false,
  error: null,
  trackingError: null,
  historyRequestId: null,
  orderRequestId: null,
  creationRequestId: null,
  trackingRequestId: null,
};

export const placeOrder = createAsyncThunk<
  Order,
  PlaceOrderRequest,
  {
    state: {
      auth: AuthState;
    };
    rejectValue: ApiError;
  }
>('orders/place', async (input, { dispatch, getState, rejectWithValue }) => {
  const userId = getState().auth.user?.id;
  try {
    const order = await apiRequest<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });

    if (getState().auth.user?.id !== userId) {
      return rejectWithValue({
        code: 'SESSION_CHANGED',
        message:
          'Your account changed. Sign in to the purchasing account to review its orders.',
      });
    }
    dispatch(removePurchasedItems(input.items));
    dispatch(invalidateProductStock());
    return order;
  } catch (error) {
    dispatch(invalidateQuote());
    return rejectWithValue(toApiError(error));
  }
});

export const fetchOrders = createAsyncThunk<
  Order[],
  void,
  {
    rejectValue: ApiError;
  }
>('orders/list', async (input, { signal, rejectWithValue }) => {
  try {
    return await apiRequest('/orders', { signal });
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const fetchOrder = createAsyncThunk<
  Order,
  string,
  {
    rejectValue: ApiError;
  }
>('orders/detail', async (id, { signal, rejectWithValue }) => {
  try {
    return await apiRequest(`/orders/${encodeURIComponent(id)}`, { signal });
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const fetchTracking = createAsyncThunk<
  TrackingResponse,
  string,
  {
    state: {
      orders: OrdersState;
    };
    rejectValue: string;
  }
>(
  'orders/tracking',
  async (id, { signal, rejectWithValue }) => {
    try {
      return await apiRequest(`/tracking/${encodeURIComponent(id)}`, { signal });
    } catch (error) {
      return rejectWithValue(toApiError(error).message);
    }
  },
  {
    condition: (input, { getState }) =>
      !getState().orders.advancing && getState().orders.trackingStatus !== 'loading',
  },
);

export const advanceTracking = createAsyncThunk<
  TrackingResponse,
  {
    id: string;
    expectedStage: number;
  },
  {
    state: {
      orders: OrdersState;
    };
    rejectValue: {
      message: string;
      latest?: TrackingResponse;
    };
  }
>(
  'orders/advance',
  async ({ id, expectedStage }, { rejectWithValue }) => {
    try {
      return await apiRequest(`/tracking/${encodeURIComponent(id)}/advance`, {
        method: 'POST',
        body: JSON.stringify({ expectedStage }),
      });
    } catch (error) {
      const latest =
        error instanceof ApiRequestError && error.status === 409
          ? (error.data as TrackingResponse | undefined)
          : undefined;
      return rejectWithValue({
        message: toApiError(error).message,
        latest,
      });
    }
  },
  { condition: (input, { getState }) => !getState().orders.advancing },
);

const slice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearTracking(state) {
      state.tracking = null;
      state.trackingRequestId = null;
      state.trackingStatus = 'idle';
      state.trackingError = null;
      state.advancing = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state, action) => {
        state.historyStatus = 'loading';
        state.historyRequestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        if (state.historyRequestId !== action.meta.requestId) {
          return;
        }
        state.items = action.payload;
        state.historyStatus = 'succeeded';
        state.historyRequestId = null;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        if (state.historyRequestId !== action.meta.requestId) {
          return;
        }
        state.historyStatus = action.meta.aborted ? 'idle' : 'failed';
        state.error = action.payload ?? null;
        state.historyRequestId = null;
      })
      .addCase(fetchOrder.pending, (state, action) => {
        state.orderStatus = 'loading';
        state.selectedOrder = null;
        state.orderRequestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(fetchOrder.fulfilled, (state, action) => {
        if (state.orderRequestId !== action.meta.requestId) {
          return;
        }
        state.selectedOrder = action.payload;
        state.orderStatus = 'succeeded';
        state.orderRequestId = null;
      })
      .addCase(fetchOrder.rejected, (state, action) => {
        if (state.orderRequestId !== action.meta.requestId) {
          return;
        }
        state.orderStatus = action.meta.aborted ? 'idle' : 'failed';
        state.error = action.payload ?? null;
        state.orderRequestId = null;
      })
      .addCase(placeOrder.pending, (state, action) => {
        state.creationStatus = 'loading';
        state.creationRequestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        if (state.creationRequestId !== action.meta.requestId) {
          return;
        }
        state.selectedOrder = action.payload;
        state.creationStatus = 'succeeded';
        state.creationRequestId = null;
      })
      .addCase(placeOrder.rejected, (state, action) => {
        if (state.creationRequestId !== action.meta.requestId) {
          return;
        }
        state.creationStatus = 'failed';
        state.error = action.payload ?? null;
        state.creationRequestId = null;
      })
      .addCase(fetchTracking.pending, (state, action) => {
        state.trackingRequestId = action.meta.requestId;
        state.trackingStatus = 'loading';
      })
      .addCase(fetchTracking.fulfilled, (state, action) => {
        if (state.trackingRequestId !== action.meta.requestId) {
          return;
        }
        state.tracking = action.payload;
        state.trackingStatus = 'succeeded';
        state.trackingError = null;
        state.trackingRequestId = null;
      })
      .addCase(fetchTracking.rejected, (state, action) => {
        if (state.trackingRequestId !== action.meta.requestId) {
          return;
        }
        state.trackingStatus = action.meta.aborted ? 'idle' : 'failed';
        state.trackingError = action.meta.aborted
          ? null
          : (action.payload ?? 'Tracking is unavailable.');
        state.trackingRequestId = null;
      })
      .addCase(advanceTracking.pending, (state, action) => {
        // Manual actions invalidate any older poll that is still returning.
        state.trackingRequestId = action.meta.requestId;
        state.advancing = true;
        state.trackingError = null;
      })
      .addCase(advanceTracking.fulfilled, (state, action) => {
        if (state.trackingRequestId !== action.meta.requestId) {
          return;
        }
        state.tracking = action.payload;
        state.trackingRequestId = null;
        state.advancing = false;
        state.trackingStatus = 'succeeded';
      })
      .addCase(advanceTracking.rejected, (state, action) => {
        if (state.trackingRequestId !== action.meta.requestId) {
          return;
        }
        if (action.payload?.latest) {
          state.tracking = action.payload.latest;
        }
        state.trackingError = action.payload?.message ?? 'Tracking could not advance.';
        state.trackingRequestId = null;
        state.advancing = false;
        state.trackingStatus = state.tracking ? 'succeeded' : 'failed';
      })
      .addMatcher(
        isAnyOf(
          beginAuth,
          sessionReceived,
          logout.pending,
          logout.fulfilled,
          fetchSession.fulfilled,
        ),
        () => initialState,
      );
  },
});

export const { clearTracking } = slice.actions;
export default slice.reducer;
