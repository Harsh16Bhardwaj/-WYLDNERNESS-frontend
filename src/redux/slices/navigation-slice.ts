import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiRequest, toApiError } from '../../lib/api-client';
import type { RequestStatus, CollectionGroup } from '../../features/products/types';

export interface NavigationProduct {
  id: string;
  slug: string;
  name: string;
  startingPriceMinor: number;
}

export interface NavigationCategory {
  id: string;
  slug: string;
  name: string;
  products: NavigationProduct[];
}

export interface NavigationGroup {
  id: CollectionGroup;
  name: string;
  categories: NavigationCategory[];
}

interface NavigationState {
  groups: NavigationGroup[];
  status: RequestStatus;
  error: string | null;
}

const initialState: NavigationState = {
  groups: [],
  status: 'idle',
  error: null,
};

export const fetchNavigation = createAsyncThunk<
  {
    groups: NavigationGroup[];
  },
  void,
  {
    rejectValue: string;
    state: {
      navigation: NavigationState;
    };
  }
>(
  'navigation/fetch',
  async (input, { rejectWithValue, signal }) => {
    try {
      return await apiRequest('/navigation', { signal });
    } catch (error) {
      return rejectWithValue(toApiError(error).message);
    }
  },
  {
    condition: (input, { getState }) =>
      !['loading', 'succeeded'].includes(getState().navigation.status),
  },
);

const slice = createSlice({
  name: 'navigation',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNavigation.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNavigation.fulfilled, (state, action) => {
        state.groups = action.payload.groups;
        state.status = 'succeeded';
      })
      .addCase(fetchNavigation.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Navigation is unavailable.';
      });
  },
});

export const selectNavigationGroups = (state: { navigation: NavigationState }) =>
  state.navigation.groups;

export const selectNavigationStatus = (state: { navigation: NavigationState }) =>
  state.navigation.status;

export const selectNavigationError = (state: { navigation: NavigationState }) =>
  state.navigation.error;

export default slice.reducer;
