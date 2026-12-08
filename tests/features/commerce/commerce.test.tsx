// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import auth, { fetchSession, sessionReceived } from '../../../src/redux/slices/auth-slice';
import cart, { addItem } from '../../../src/redux/slices/cart-slice';
import products from '../../../src/redux/slices/products-slice';
import navigation from '../../../src/redux/slices/navigation-slice';
import addresses from '../../../src/redux/slices/addresses-slice';
import orders from '../../../src/redux/slices/orders-slice';
import { CartProvider } from '../../../src/components/cart/CartDrawer';
import { ProtectedRoute } from '../../../src/features/auth/AuthGuard';
import { CartPage } from '../../../src/pages/checkout/CartPage';
import { CheckoutPage } from '../../../src/pages/checkout/CheckoutPage';
import { AuthPage } from '../../../src/pages/auth/AuthPage';
import { ExplorerPage } from '../../../src/pages/auth/ExplorerPage';
import { OrderPage } from '../../../src/pages/account/OrdersPage';
import { TrackingPage } from '../../../src/pages/account/TrackingPage';
import {
  cartItem,
  cartQuote,
  shopper,
  address,
  order,
  tracking,
} from '../../fixtures/commerce';

const response = (data: unknown) =>
  new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

function makeStore(signedIn = false) {
  let session = auth(undefined, fetchSession.pending('bootstrap', undefined));
  session = auth(session, fetchSession.fulfilled(null, 'bootstrap', undefined));
  if (signedIn) {
    session = auth(session, sessionReceived(shopper));
  }
  return configureStore({
    reducer: {
      auth,
      cart,
      addresses,
      orders,
      products,
      navigation,
    },
    preloadedState: { auth: session },
  });
}

function Location() {
  return (
    <output aria-label="Current path">
      {useLocation().pathname}
      {useLocation().search}
    </output>
  );
}

beforeEach(() => {
  window.scrollTo = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.clear();
});

describe('purchase journey', () => {
  it('keeps a guest bag through login, selects the saved address, places an order and preserves later additions', async () => {
    let finishOrder!: (value: Response) => void;
    const pendingOrder = new Promise<Response>((resolve) => {
      finishOrder = resolve;
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options) => {
      if (String(url).endsWith('/cart/quote')) {
        return response(cartQuote);
      }
      if (String(url).endsWith('/auth/login')) {
        return response(shopper);
      }
      if (String(url).endsWith('/users/me/addresses')) {
        return response([address]);
      }
      if (String(url).endsWith('/orders') && options?.method === 'POST') {
        return pendingOrder;
      }
      if (String(url).includes('/orders/')) {
        return response(order);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const store = makeStore();
    store.dispatch(addItem(cartItem));
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/cart']}>
          <CartProvider>
            <Location />
            <Routes>
              <Route path="/cart" element={<CartPage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-success/:orderId" element={<OrderPage success />} />
              </Route>
            </Routes>
          </CartProvider>
        </MemoryRouter>
      </Provider>,
    );

    const user = userEvent.setup();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Proceed to Checkout →' }).hasAttribute('disabled'),
      ).toBe(false),
    );
    await user.click(screen.getByRole('button', { name: 'Proceed to Checkout →' }));
    await screen.findByRole('form', { name: 'Sign in' });
    expect(screen.getByLabelText('Current path').textContent).toBe(
      '/login?redirect=%2Fcheckout',
    );
    expect(store.getState().cart.items).toHaveLength(1);
    await user.type(screen.getByLabelText('Email address'), shopper.email);
    await user.type(screen.getByLabelText('Password'), 'A private passphrase!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('radio', { name: 'Deliver to home' });
    expect(
      (screen.getByRole('radio', { name: 'Deliver to home' }) as HTMLInputElement).checked,
    ).toBe(true);
    await user.click(screen.getAllByRole('button', { name: 'Continue →' })[0]!);
    await screen.findByRole('region', { name: 'Delivery stage' });
    await waitFor(() => expect(store.getState().cart.quoteStatus).toBe('succeeded'));
    await user.click(screen.getAllByRole('button', { name: 'Continue →' })[0]!);
    await screen.findByRole('radio', { name: /Cash on Delivery/ });
    await user.click(screen.getByRole('checkbox', { name: /I have reviewed/ }));
    await user.click(screen.getAllByRole('button', { name: 'Place COD order' })[0]!);
    await waitFor(() => expect(store.getState().orders.creationStatus).toBe('loading'));
    expect(store.getState().cart.items).toHaveLength(1);
    act(() => {
      store.dispatch(addItem(cartItem));
    });
    await act(async () => {
      finishOrder(response(order));
    });
    await screen.findByRole('heading', { name: 'Your next adventure is on its way.' });
    expect(store.getState().cart.items[0]!.quantity).toBe(1);
    const request = fetch.mock.calls.find(
      ([url, options]) => String(url).endsWith('/orders') && options?.method === 'POST',
    );
    const input = JSON.parse(request![1]!.body as string);
    expect(input.items).toEqual([
      {
        variantId: cartItem.variantId,
        quantity: 1,
      },
    ]);
    expect(input.idempotencyKey).toBeTruthy();
    expect(input.payableMinor).toBeUndefined();
  });

  it('preserves the checkout destination through registration and skipping onboarding', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/cart/quote')) {
        return response(cartQuote);
      }
      return response({
        ...shopper,
        onboardingStatus: String(url).includes('/skip') ? 'skipped' : 'pending',
      });
    });
    const store = makeStore();
    store.dispatch(addItem(cartItem));
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/register?redirect=%2Fcheckout']}>
          <Location />
          <Routes>
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/onboarding" element={<ExplorerPage />} />
            <Route path="/checkout" element={<h1>Checkout resumed</h1>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('First name'), 'Trail');
    await user.type(screen.getByLabelText('Last name'), 'Tester');
    await user.type(screen.getByLabelText('Email address'), shopper.email);
    await user.type(screen.getByLabelText('Password'), 'A private passphrase!');
    await user.type(screen.getByLabelText('Confirm password'), 'A private passphrase!');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('button', { name: 'Skip onboarding' });
    await user.click(screen.getByRole('button', { name: 'Skip onboarding' }));
    await screen.findByRole('heading', { name: 'Checkout resumed' });
    expect(store.getState().cart.items[0]!.quantity).toBe(1);
    expect(store.getState().auth.user?.onboardingStatus).toBe('skipped');
  });

  it('sends manual advancement to the backend and stops polling once Delivered', async () => {
    vi.useFakeTimers();
    const delivered = {
      ...tracking,
      currentStage: 4,
      status: 'delivered',
      nextTransitionAt: null,
    };
    let gets = 0;
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, options) => {
      if (options?.method === 'POST') {
        return response({
          ...tracking,
          currentStage: 1,
          status: 'delhi_transit',
        });
      }
      gets += 1;
      return response(gets > 1 ? delivered : tracking);
    });
    const store = makeStore(true);
    await act(async () => {
      render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[`/track/${tracking.trackingId}`]}>
            <Routes>
              <Route path="/track/:trackingId" element={<TrackingPage />} />
            </Routes>
          </MemoryRouter>
        </Provider>,
      );
    });
    expect(store.getState().orders.tracking?.currentStage).toBe(0);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Advance 20 seconds' }));
    });
    const call = fetch.mock.calls.find(([, options]) => options?.method === 'POST');
    expect(String(call?.[0])).toContain(`/tracking/${tracking.trackingId}/advance`);
    expect(JSON.parse(call![1]!.body as string)).toEqual({ expectedStage: 0 });
    expect(store.getState().orders.tracking?.currentStage).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(store.getState().orders.tracking?.currentStage).toBe(4);
    const count = fetch.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(fetch.mock.calls.length).toBe(count);
    expect(
      screen.getByRole('button', { name: 'Advance 20 seconds' }).hasAttribute('disabled'),
    ).toBe(true);
  });
});
