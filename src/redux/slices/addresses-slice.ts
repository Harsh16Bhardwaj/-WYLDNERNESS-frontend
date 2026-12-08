import { createAsyncThunk, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { apiRequest, toApiError, type ApiError } from '../../lib/api-client';
import { beginAuth, fetchSession, logout, sessionReceived } from './auth-slice';
import type { Address, AddressInput } from '../../features/addresses/types';
import type { RequestStatus } from '../../features/products/types';

interface AddressesState {
  items: Address[];
  status: RequestStatus;
  mutationStatus: RequestStatus;
  error: ApiError | null;
  requestId: string | null;
  mutationRequestId: string | null;
}

const initialState: AddressesState = {
  items: [],
  status: 'idle',
  mutationStatus: 'idle',
  error: null,
  requestId: null,
  mutationRequestId: null,
};

interface AddressRequestConfig {
  rejectValue: ApiError;
}

export const fetchAddresses = createAsyncThunk<Address[], void, AddressRequestConfig>(
  'addresses/list',
  async (input, { signal, rejectWithValue }) => {
    try {
      return await apiRequest('/users/me/addresses', { signal });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

export const addAddress = createAsyncThunk<Address, AddressInput, AddressRequestConfig>(
  'addresses/add',
  async (input, { rejectWithValue }) => {
    try {
      return await apiRequest('/users/me/addresses', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

export const updateAddress = createAsyncThunk<
  Address,
  {
    id: string;
    input: Partial<AddressInput>;
  },
  AddressRequestConfig
>('addresses/update', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await apiRequest(`/users/me/addresses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const deleteAddress = createAsyncThunk<string, string, AddressRequestConfig>(
  'addresses/delete',
  async (id, { rejectWithValue }) => {
    try {
      await apiRequest(`/users/me/addresses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        body: '{}',
      });

      return id;
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

const slice = createSlice({
  name: 'addresses',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAddresses.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAddresses.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) {
          return;
        }
        state.items = action.payload;
        state.status = 'succeeded';
        state.requestId = null;
      })
      .addCase(fetchAddresses.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) {
          return;
        }
        state.status = action.meta.aborted ? 'idle' : 'failed';
        state.error = action.meta.aborted ? null : (action.payload ?? null);
        state.requestId = null;
      })
      .addCase(deleteAddress.fulfilled, (state, action) => {
        if (state.mutationRequestId !== action.meta.requestId) {
          return;
        }
        const wasDefault = state.items.find(
          (address) => address.id === action.payload,
        )?.isDefault;
        state.items = state.items.filter((address) => address.id !== action.payload);
        if (wasDefault && state.items[0]) {
          state.items[0].isDefault = true;
        }
        state.mutationStatus = 'succeeded';
        state.mutationRequestId = null;
      })
      .addMatcher(
        isAnyOf(addAddress.pending, updateAddress.pending, deleteAddress.pending),
        (state, action) => {
          state.mutationStatus = 'loading';
          state.mutationRequestId = action.meta.requestId;
          state.requestId = null;
          state.error = null;
        },
      )
      .addMatcher(isAnyOf(addAddress.fulfilled, updateAddress.fulfilled), (state, action) => {
        if (state.mutationRequestId !== action.meta.requestId) {
          return;
        }
        if (action.payload.isDefault) {
          state.items.forEach((address) => {
            address.isDefault = false;
          });
        }
        const index = state.items.findIndex((address) => address.id === action.payload.id);
        if (index < 0) {
          state.items.push(action.payload);
        } else {
          state.items[index] = action.payload;
        }
        state.mutationStatus = 'succeeded';
        state.mutationRequestId = null;
      })
      .addMatcher(
        isAnyOf(addAddress.rejected, updateAddress.rejected, deleteAddress.rejected),
        (state, action) => {
          if (state.mutationRequestId !== action.meta.requestId) {
            return;
          }
          state.mutationStatus = 'failed';
          state.error = action.payload ?? null;
          state.mutationRequestId = null;
        },
      )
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

export default slice.reducer;
