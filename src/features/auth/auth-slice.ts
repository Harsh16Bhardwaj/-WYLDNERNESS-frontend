import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { apiRequest, ApiRequestError, toApiError, type ApiError } from '../../lib/api-client';

export interface UserPreferences {
  activities: string[];
  conditions: string[];
  seasons: string[];
  tripDuration: string[];
  collectionGroups: string[];
  experienceLevel: 'beginner' | 'occasional' | 'regular' | 'experienced' | null;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  createdAt: string;
  preferences: UserPreferences | null;
  onboardingStatus: 'pending' | 'completed' | 'skipped';
}

export interface AuthState {
  user: User | null;
  sessionStatus: 'unknown' | 'authenticated' | 'anonymous' | 'error';
  // A login or logout can finish while an older session request is still in flight.
  sessionRequestId: string | null;
  mutationStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: ApiError | null;
}

const initialState: AuthState = {
  user: null,
  sessionStatus: 'unknown',
  sessionRequestId: null,
  mutationStatus: 'idle',
  error: null,
};

type ThunkConfig = {
  rejectValue: ApiError;
  state: {
    auth: AuthState;
  };
};

export const fetchSession = createAsyncThunk<User | null, void, ThunkConfig>(
  'auth/session',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest<User>('/auth/me');
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        return null;
      }

      return rejectWithValue(toApiError(error));
    }
  },
  {
    condition: (_, { getState }) =>
      !getState().auth.sessionRequestId && getState().auth.mutationStatus !== 'loading',
  },
);

export const logout = createAsyncThunk<void, void, ThunkConfig>(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: '{}',
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
  { condition: (_, { getState }) => getState().auth.mutationStatus !== 'loading' },
);

export const savePreferences = createAsyncThunk<User, UserPreferences, ThunkConfig>(
  'auth/preferences',
  async (preferences, { rejectWithValue }) => {
    try {
      return await apiRequest<User>('/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(preferences),
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
  { condition: (_, { getState }) => getState().auth.mutationStatus !== 'loading' },
);

export const skipOnboarding = createAsyncThunk<User, void, ThunkConfig>(
  'auth/skip',
  async (_, { rejectWithValue }) => {
    try {
      return await apiRequest<User>('/users/me/onboarding/skip', {
        method: 'POST',
        body: '{}',
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
  { condition: (_, { getState }) => getState().auth.mutationStatus !== 'loading' },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    beginAuth(state) {
      state.mutationStatus = 'loading';
      state.error = null;
      state.sessionRequestId = null;
    },
    sessionReceived(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.sessionStatus = 'authenticated';
      state.mutationStatus = 'succeeded';
    },
    authFailed(state, action: PayloadAction<ApiError>) {
      state.mutationStatus = 'failed';
      state.error = action.payload;
    },
    clearAuthError(state) {
      state.error = null;
      if (state.mutationStatus !== 'loading') {
        state.mutationStatus = 'idle';
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSession.pending, (state, action) => {
        state.sessionRequestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(fetchSession.fulfilled, (state, action) => {
        if (state.sessionRequestId !== action.meta.requestId) {
          return;
        }

        state.user = action.payload;
        state.sessionStatus = action.payload ? 'authenticated' : 'anonymous';
        state.sessionRequestId = null;
      })
      .addCase(fetchSession.rejected, (state, action) => {
        if (state.sessionRequestId !== action.meta.requestId) {
          return;
        }

        state.sessionStatus = 'error';
        state.sessionRequestId = null;
        state.error = action.payload ?? null;
      })
      .addCase(savePreferences.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
        state.sessionRequestId = null;
      })
      .addCase(savePreferences.fulfilled, (state, action) => {
        state.user = action.payload;
        state.mutationStatus = 'succeeded';
      })
      .addCase(savePreferences.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(skipOnboarding.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
        state.sessionRequestId = null;
      })
      .addCase(skipOnboarding.fulfilled, (state, action) => {
        state.user = action.payload;
        state.mutationStatus = 'succeeded';
      })
      .addCase(skipOnboarding.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = action.payload ?? null;
      })
      .addCase(logout.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
        state.sessionRequestId = null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.sessionStatus = 'anonymous';
        state.mutationStatus = 'succeeded';
      })
      .addCase(logout.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = action.payload ?? null;
      });
  },
});

export const { clearAuthError, beginAuth, sessionReceived, authFailed } = authSlice.actions;

export default authSlice.reducer;

export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;

export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.sessionStatus === 'authenticated';

export const selectAuthStatus = (state: { auth: AuthState }) => state.auth.mutationStatus;

export const selectIsAuthInitialized = (state: { auth: AuthState }) =>
  state.auth.sessionStatus !== 'unknown';

export const selectUserPreferences = (state: { auth: AuthState }) =>
  state.auth.user?.preferences ?? null;

export const selectOnboardingStatus = (state: { auth: AuthState }) =>
  state.auth.user?.onboardingStatus ?? null;
