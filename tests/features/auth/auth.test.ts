import { describe, expect, it } from 'vitest';
import reducer, {
  fetchSession,
  beginAuth,
  sessionReceived,
  logout,
} from '../../../src/features/auth/auth-slice';
import { loginSchema, registerSchema } from '../../../src/features/auth/auth.schema';
import { safeReturnPath } from '../../../src/lib/navigation';

const user = {
  id: 'user-1',
  name: 'Trail User',
  firstName: 'Trail',
  lastName: 'User',
  preferences: null,
  onboardingStatus: 'pending' as const,
  email: 'trail@example.com',
  createdAt: '2026-12-07T00:00:00.000Z',
};

describe('auth boundaries and session state', () => {
  it('normalizes email without changing passwords', () => {
    expect(
      loginSchema.parse({
        email: ' TRAIL@EXAMPLE.COM ',
        password: ' spaces stay ',
      }),
    ).toEqual({
      email: 'trail@example.com',
      password: ' spaces stay ',
    });
  });
  it('validates password confirmation and the bcrypt byte boundary', () => {
    expect(
      registerSchema.safeParse({
        name: 'User',
        email: user.email,
        password: 'password12',
        confirmPassword: 'different',
      }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        email: user.email,
        password: 'é'.repeat(37),
      }).success,
    ).toBe(false);
  });
  it('blocks external, protocol-relative and backslash return destinations', () => {
    for (const value of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/login',
      '/register',
    ]) {
      expect(safeReturnPath(value)).toBe('/');
    }

    expect(safeReturnPath('/profile?tab=details')).toBe('/profile?tab=details');
  });
  it('does not let an old session response overwrite a newer login', () => {
    let state = reducer(undefined, fetchSession.pending('old', undefined));
    state = reducer(state, beginAuth());
    state = reducer(state, sessionReceived(user));
    state = reducer(state, fetchSession.fulfilled(null, 'old', undefined));
    expect(state.user).toEqual(user);
    expect(state.sessionStatus).toBe('authenticated');
  });
  it('keeps network failure distinct from an anonymous session', () => {
    let state = reducer(undefined, fetchSession.pending('session', undefined));
    state = reducer(
      state,
      fetchSession.rejected(null, 'session', undefined, {
        code: 'NETWORK_ERROR',
        message: 'Retry',
      }),
    );
    expect(state.sessionStatus).toBe('error');
  });
  it('clears identity only after logout succeeds', () => {
    let state = reducer(undefined, sessionReceived(user));
    state = reducer(
      state,
      logout.rejected(null, 'logout', undefined, {
        code: 'NETWORK_ERROR',
        message: 'Retry',
      }),
    );
    expect(state.user).toEqual(user);
    state = reducer(state, logout.fulfilled(undefined, 'logout', undefined));
    expect(state.user).toBeNull();
    expect(state.sessionStatus).toBe('anonymous');
  });
});
