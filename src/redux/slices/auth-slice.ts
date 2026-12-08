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

// This is the authentication information kept in Redux.
// Passwords and other credentials are deliberately not part of this state.
export interface AuthState {
  user: User | null;
  sessionStatus: 'unknown' | 'authenticated' | 'anonymous' | 'error';
  // Remembers which session check is current so an older answer cannot replace it.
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

// Thunks return safe API errors and read the existing auth state.
type ThunkConfig = {
  rejectValue: ApiError;
  state: {
    auth: AuthState;
  };
};

// Check whether a session cookie belongs to a signed-in user.
// It returns a User when signed in, null when the server says "not signed in",
// and an ApiError for other failures such as a network problem.
export const fetchSession = createAsyncThunk<User | null, void, ThunkConfig>(
  'auth/session',
  async (input, { rejectWithValue }) => {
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
    condition: (input, thunkApi) => {
      const authState = thunkApi.getState().auth;
      const sessionCheckIsRunning = authState.sessionRequestId !== null;
      const authChangeIsRunning = authState.mutationStatus === 'loading';

      return !sessionCheckIsRunning && !authChangeIsRunning;
    },
  },
);

// Tell the server to clear the sign-in cookie. The returned value is void
// because the app does not need any response data after logout succeeds.
export const logout = createAsyncThunk<void, void, ThunkConfig>(
  'auth/logout',
  async (input, { rejectWithValue }) => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: '{}',
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
  // Avoid starting another account-changing request while one is in progress.
  {
    condition: (input, thunkApi) => {
      const authState = thunkApi.getState().auth;
      const authChangeIsRunning = authState.mutationStatus === 'loading';

      return !authChangeIsRunning;
    },
  },
);

// Save the customer's choices from onboarding or the preferences page.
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
  // Do not send two profile changes at the same time.
  {
    condition: (preferences, thunkApi) => {
      const authState = thunkApi.getState().auth;
      const authChangeIsRunning = authState.mutationStatus === 'loading';

      return !authChangeIsRunning;
    },
  },
);

// Mark onboarding as skipped without sending any preference answers.
export const skipOnboarding = createAsyncThunk<User, void, ThunkConfig>(
  'auth/skip',
  async (input, { rejectWithValue }) => {
    try {
      return await apiRequest<User>('/users/me/onboarding/skip', {
        method: 'POST',
        body: '{}',
      });
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
  // Use the same one-account-change-at-a-time rule as the other mutations.
  {
    condition: (input, thunkApi) => {
      const authState = thunkApi.getState().auth;
      const authChangeIsRunning = authState.mutationStatus === 'loading';

      return !authChangeIsRunning;
    },
  },
);

// createSlice connects actions to the auth state. The reducers below are
// synchronous actions; extraReducers handles the async thunk stages.
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // A name change updates shared account details without starting a new session.
    profileUpdated(state, action: PayloadAction<User>) {
      if (state.user?.id !== action.payload.id) {
        return;
      }

      state.user.firstName = action.payload.firstName;
      state.user.lastName = action.payload.lastName;
      state.user.name = action.payload.name;
    },

    // Login and registration submit credentials outside Redux. This action
    // marks that request as loading without putting the credentials in Redux.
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
      // A session lookup may finish after login/logout. Ignore the older answer.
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
      // A network/server problem is different from being signed out.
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

      // Keep the account visible if logout fails, rather than pretending it succeeded.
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

export const { clearAuthError, beginAuth, sessionReceived, authFailed, profileUpdated } =
  authSlice.actions;

export default authSlice.reducer;

// Selectors are small read-only helpers for components that need auth data.
export const selectCurrentUser = (state: { auth: AuthState }) => {
  return state.auth.user;
};

export const selectIsAuthenticated = (state: { auth: AuthState }) => {
  return state.auth.sessionStatus === 'authenticated';
};

export const selectAuthStatus = (state: { auth: AuthState }) => {
  return state.auth.mutationStatus;
};

export const selectIsAuthInitialized = (state: { auth: AuthState }) => {
  return state.auth.sessionStatus !== 'unknown';
};

export const selectUserPreferences = (state: { auth: AuthState }) => {
  return state.auth.user?.preferences ?? null;
};

export const selectOnboardingStatus = (state: { auth: AuthState }) => {
  return state.auth.user?.onboardingStatus ?? null;
};
