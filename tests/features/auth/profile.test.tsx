// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import auth, { sessionReceived } from '../../../src/redux/slices/auth-slice';
import cart, { addItem } from '../../../src/redux/slices/cart-slice';
import addresses, { fetchAddresses } from '../../../src/redux/slices/addresses-slice';
import orders, { fetchOrders } from '../../../src/redux/slices/orders-slice';
import { ProfilePage } from '../../../src/pages/account/ProfilePage';
import { shopper, cartItem, address, order } from '../../fixtures/commerce';

function renderProfile() {
  const store = configureStore({ reducer: { auth, cart, addresses, orders } });
  store.dispatch(sessionReceived(shopper));
  store.dispatch(addItem(cartItem));
  store.dispatch(fetchAddresses.pending('addresses', undefined));
  store.dispatch(fetchAddresses.fulfilled([address], 'addresses', undefined));
  store.dispatch(fetchOrders.pending('orders', undefined));
  store.dispatch(fetchOrders.fulfilled([order], 'orders', undefined));

  render(
    <Provider store={store}>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </Provider>,
  );
  return store;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('profile editing', () => {
  it('cancels drafts without fetching and links to existing account screens', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    const store = renderProfile();
    expect(screen.getByRole('link', { name: /Manage addresses/ }).getAttribute('href')).toBe(
      '/account/addresses',
    );
    expect(
      screen.getByRole('link', { name: /View and track orders/ }).getAttribute('href'),
    ).toBe('/account/orders');
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.clear(screen.getByLabelText('First name'));
    await user.type(screen.getByLabelText('First name'), 'Draft');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('textbox', { name: 'First name' })).toBeNull();
    expect(store.getState().auth.user?.firstName).toBe(shopper.firstName);
    expect(fetch).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    expect((screen.getByLabelText('First name') as HTMLInputElement).value).toBe(
      shopper.firstName,
    );
  });

  it('validates locally before sending a profile request', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    renderProfile();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.clear(screen.getByLabelText('First name'));
    await user.type(screen.getByLabelText('First name'), '   ');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByText('Enter your first name.')).toBeDefined();
    expect(screen.queryByRole('textbox', { name: /Email/ })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('saves trimmed names and preserves the bag, addresses and orders', async () => {
    let finishSave!: (value: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      finishSave = resolve;
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockReturnValue(pending);
    const user = userEvent.setup();
    const store = renderProfile();
    const before = store.getState();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.clear(screen.getByLabelText('First name'));
    await user.type(screen.getByLabelText('First name'), ' Updated ');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('button', { name: 'Saving...' }).hasAttribute('disabled')).toBe(
      true,
    );

    const updated = { ...shopper, firstName: 'Updated', name: 'Updated Tester' };
    await act(async () => {
      finishSave(new Response(JSON.stringify({ data: updated }), { status: 200 }));
    });
    await screen.findByText('Profile updated.');
    const options = fetch.mock.calls[0]![1]!;
    expect(fetch.mock.calls[0]![0]).toBe('/api/v1/users/me/profile');
    expect(JSON.parse(String(options.body))).toEqual({
      firstName: 'Updated',
      lastName: 'Tester',
    });
    expect(options.credentials).toBe('include');
    expect(store.getState().auth.user?.name).toBe(updated.name);
    expect(store.getState().cart).toEqual(before.cart);
    expect(store.getState().addresses).toEqual(before.addresses);
    expect(store.getState().orders).toEqual(before.orders);
  });

  it('retains failed drafts for retry and displays server field errors', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please correct the highlighted fields.',
            fields: { firstName: 'Please check this name.' },
          },
        }),
        { status: 400 },
      ),
    );
    const user = userEvent.setup();
    const store = renderProfile();
    await user.click(screen.getByRole('button', { name: 'Edit profile' }));
    await user.clear(screen.getByLabelText('First name'));
    await user.type(screen.getByLabelText('First name'), 'Retry');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('alert');
    expect(screen.getByText('Please check this name.')).toBeDefined();
    expect((screen.getByLabelText('First name') as HTMLInputElement).value).toBe('Retry');
    expect(store.getState().auth.user?.firstName).toBe(shopper.firstName);

    fetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ data: { ...shopper, firstName: 'Retry', name: 'Retry Tester' } }),
        { status: 200 },
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Profile updated.');
    expect(store.getState().auth.user?.firstName).toBe('Retry');
  });
});
