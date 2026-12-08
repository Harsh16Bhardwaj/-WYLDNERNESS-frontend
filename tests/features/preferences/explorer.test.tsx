// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useState } from 'react';
import auth, {
  fetchSession,
  sessionReceived,
  type User,
} from '../../../src/redux/slices/auth-slice';
import { GuestRoute, ProtectedRoute } from '../../../src/features/auth/AuthGuard';
import { ExplorerPage } from '../../../src/pages/auth/ExplorerPage';
import { AuthPage } from '../../../src/pages/auth/AuthPage';
import { RecoveryCodeInput } from '../../../src/components/RecoveryCodeInput';

const explorer: User = {
  id: 'explorer',
  name: 'Trail Tester',
  firstName: 'Trail',
  lastName: 'Tester',
  email: 'trail@example.com',
  preferences: null,
  onboardingStatus: 'pending',
  createdAt: '2026-12-07T00:00:00.000Z',
};

beforeEach(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderExplorer(user = explorer, edit = false) {
  const store = configureStore({
    reducer: { auth },
    preloadedState: { auth: auth(undefined, sessionReceived(user)) },
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<ExplorerPage edit={edit} />} />
          <Route path="/" element={<h1>Storefront</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );

  return store;
}

describe('Explorer Profile interactions', () => {
  it.each(['completed', 'skipped'] as const)(
    'does not reopen onboarding for a %s user',
    async (onboardingStatus) => {
      const fetch = vi.spyOn(globalThis, 'fetch');
      renderExplorer({ ...explorer, onboardingStatus });
      await screen.findByRole('heading', { name: 'Storefront' });
      expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it('keeps selections on back navigation and submits expanded canonical values only on completion', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            ...explorer,
            onboardingStatus: 'completed',
          },
        }),
        { status: 200 },
      ),
    );
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByRole('button', { name: 'Hiking' }));
    expect(fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'Cold & snowy' }));
    await user.click(screen.getByRole('button', { name: 'Winter' }));
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByRole('button', { name: 'Hiking' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      screen.getByRole('button', { name: 'Cold & snowy' }).getAttribute('aria-pressed'),
    ).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'CARRY' }));
    await user.click(screen.getByRole('radio', { name: 'Regular trekker' }));
    await user.click(screen.getByRole('button', { name: 'Complete your profile' }));
    await screen.findByRole('heading', { name: 'The mountains await.' });
    const payload = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    expect(payload.activities).toEqual(['hiking', 'day-hiking', 'hill-walking']);
    expect(payload.conditions).toEqual(['cold']);
    expect(payload.collectionGroups).toEqual(['carry']);
    expect(payload.experienceLevel).toBe('regular');
  });
  it('skips without submitting an unsaved draft', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            ...explorer,
            onboardingStatus: 'skipped',
          },
        }),
        { status: 200 },
      ),
    );
    const user = userEvent.setup();
    renderExplorer();
    await user.click(screen.getByRole('button', { name: 'Hiking' }));
    await user.click(screen.getByRole('button', { name: 'Skip onboarding' }));
    await screen.findByRole('heading', { name: 'Storefront' });
    expect(fetch.mock.calls[0]?.[1]?.body).toBe('{}');
  });
  it('reconstructs grouped saved values in the preferences editor', () => {
    renderExplorer(
      {
        ...explorer,
        preferences: {
          activities: ['hill-walking'],
          conditions: [],
          seasons: ['winter'],
          tripDuration: [],
          collectionGroups: ['wear'],
          experienceLevel: null,
        },
      },
      true,
    );
    expect(screen.getByRole('button', { name: 'Hiking' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Winter' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'WEAR' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
  it('retains the draft after a failed save for retry', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    renderExplorer(explorer, true);
    await user.click(screen.getByRole('button', { name: 'Backpacking' }));
    await user.click(screen.getByRole('button', { name: 'Save preferences' }));
    await screen.findByRole('alert');
    expect(
      screen.getByRole('button', { name: 'Backpacking' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Save preferences' }).hasAttribute('disabled'),
    ).toBe(false);
  });
});

it('supports full-code paste and keyboard navigation without persisting the recovery code', async () => {
  function CodeForm() {
    const [code, setCode] = useState<string[]>(Array(6).fill(''));

    return <RecoveryCodeInput value={code} onChange={setCode} disabled={false} />;
  }
  const user = userEvent.setup();
  render(<CodeForm />);
  await user.click(screen.getByLabelText('Code digit 1'));
  await user.paste('123456');
  for (let index = 0; index < 6; index++) {
    expect((screen.getByLabelText(`Code digit ${index + 1}`) as HTMLInputElement).value).toBe(
      String(index + 1),
    );
  }

  expect(document.activeElement).toBe(screen.getByLabelText('Code digit 6'));
  await user.keyboard('{ArrowLeft}');
  expect(document.activeElement).toBe(screen.getByLabelText('Code digit 5'));
});

it('registers into onboarding without putting credentials in Redux action metadata', async () => {
  const fetch = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(JSON.stringify({ data: explorer }), { status: 201 }));
  const actions: unknown[] = [];
  const capture: Middleware = () => (next) => (action) => {
    actions.push(action);

    return next(action);
  };
  const store = configureStore({
    reducer: { auth },
    middleware: (defaults) => defaults().concat(capture),
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/onboarding" element={<h1>Explorer setup</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('First name'), 'Trail');
  await user.type(screen.getByLabelText('Last name'), 'Tester');
  await user.type(screen.getByLabelText('Email address'), 'trail@example.com');
  await user.type(screen.getByLabelText('Password', { exact: true }), 'A private passphrase');
  await user.type(
    screen.getByLabelText('Confirm password', { exact: true }),
    'A private passphrase',
  );
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByRole('heading', { name: 'Explorer setup' });
  expect(JSON.stringify(actions)).not.toContain('A private passphrase');
  expect(fetch).toHaveBeenCalledOnce();
  await waitFor(() => expect(store.getState().auth.user?.id).toBe(explorer.id));
});

it('waits for auth initialization before redirecting and preserves the intended destination', async () => {
  const initial = auth(undefined, fetchSession.pending('initial', undefined));
  const store = configureStore({
    reducer: { auth },
    preloadedState: { auth: initial },
  });
  function Destination() {
    return (
      <>
        <h1>Login destination</h1>
        <p>{useLocation().search}</p>
      </>
    );
  }
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/account/preferences']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/account/preferences" element={<h1>Private preferences</h1>} />
          </Route>
          <Route path="/login" element={<Destination />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  expect(screen.queryByRole('heading', { name: 'Login destination' })).toBeNull();
  act(() => {
    store.dispatch(fetchSession.fulfilled(null, 'initial', undefined));
  });
  await screen.findByRole('heading', { name: 'Login destination' });
  expect(screen.getByText('?redirect=%2Faccount%2Fpreferences')).toBeDefined();
});

it('does not force completed returning users back into onboarding', async () => {
  const store = configureStore({
    reducer: { auth },
    preloadedState: {
      auth: auth(
        undefined,
        sessionReceived({
          ...explorer,
          onboardingStatus: 'completed',
        }),
      ),
    },
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<h1>Login page</h1>} />
          </Route>
          <Route path="/" element={<h1>Storefront</h1>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByRole('heading', { name: 'Storefront' });
});

it.each(['pending', 'completed'] as const)(
  'preserves the checkout destination when a %s user logs in',
  async (onboardingStatus) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { ...explorer, onboardingStatus },
        }),
        { status: 200 },
      ),
    );

    const store = configureStore({ reducer: { auth } });

    function Destination() {
      const location = useLocation();
      return (
        <output aria-label="Login destination">
          {location.pathname}
          {location.search}
        </output>
      );
    }

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/login?redirect=%2Fcheckout']}>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/onboarding" element={<Destination />} />
            <Route path="/checkout" element={<Destination />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), explorer.email);
    await user.type(
      screen.getByLabelText('Password', { exact: true }),
      'A private passphrase',
    );
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const destination = await screen.findByLabelText('Login destination');
    const expected =
      onboardingStatus === 'pending' ? '/onboarding?redirect=%2Fcheckout' : '/checkout';
    expect(destination.textContent).toBe(expected);
  },
);
