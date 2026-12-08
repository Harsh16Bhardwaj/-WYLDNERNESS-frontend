// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import cart from '../../../src/redux/slices/cart-slice';
import { ChecklistPage } from '../../../src/pages/treks/ChecklistPage';
import { loadChecklists } from '../../../src/features/checklist/storage';
import { productDetail } from '../../fixtures/commerce';
import type { ProductDetail } from '../../../src/features/products/types';

function response(product: ProductDetail) {
  return new Response(JSON.stringify({ data: product }), { status: 200 });
}

function productFor(slug: string): ProductDetail {
  const variant = { ...productDetail.variants[0]!, id: slug + '-default' };
  return {
    ...productDetail,
    id: slug,
    slug,
    name: slug,
    defaultVariantId: variant.id,
    // The default deliberately is not the first variant in the response.
    variants: [{ ...variant, id: slug + '-other' }, variant],
  };
}

function renderChecklist() {
  const store = configureStore({ reducer: { cart } });
  const view = render(
    <Provider store={store}>
      <MemoryRouter>
        <ChecklistPage />
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...view };
}

function row(name: string) {
  return within(screen.getByText(name).closest('li')!);
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('trek packing checklist', () => {
  it('seeds each trek only when opened and restores edits from browser storage', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    const view = renderChecklist();
    expect(screen.queryByText('Day pack')).toBeNull();
    expect(loadChecklists().lists).toEqual({});

    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    await user.click(row('Day pack').getByRole('button', { name: 'Prioritize' }));
    await user.click(row('Water flask').getByRole('button', { name: 'I already own it' }));
    await user.click(screen.getByRole('checkbox', { name: 'Packed: Walking poles' }));
    await user.type(screen.getByLabelText('Item name'), 'Head torch');
    await user.type(
      screen.getByLabelText('Short description (optional)'),
      'Bring spare batteries.',
    );
    await user.click(screen.getByRole('button', { name: 'Add item to checklist' }));

    expect(fetch).not.toHaveBeenCalled();
    view.unmount();
    renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    expect(
      row('Day pack')
        .getByRole('button', { name: 'Prioritized' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      row('Water flask')
        .getByRole('button', { name: 'Already owned' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      (screen.getByRole('checkbox', { name: 'Packed: Walking poles' }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(screen.getByText('Bring spare batteries.')).toBeDefined();

    await user.click(screen.getByRole('button', { name: /Mountain & multi-day/ }));
    expect(screen.queryByText('Head torch')).toBeNull();
    expect(screen.getByText('Two-person tent')).toBeDefined();
  });

  it('adds default API variants and excludes owned, packed and custom supplies', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
      response(productFor(String(url).split('/').at(-1)!)),
    );
    const user = userEvent.setup();
    const { store } = renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    await user.click(row('Water flask').getByRole('button', { name: 'I already own it' }));
    await user.click(screen.getByRole('checkbox', { name: 'Packed: Walking poles' }));
    await user.type(screen.getByLabelText('Item name'), 'Head torch');
    await user.click(screen.getByRole('button', { name: 'Add item to checklist' }));
    await user.click(screen.getByRole('button', { name: 'Add needed gear to bag' }));
    await screen.findByText('2 gear items added to your bag.');

    expect(store.getState().cart.items.map((item) => item.variantId)).toEqual([
      'monolith-32-default',
      'wayfarer-cap-default',
    ]);
    expect(store.getState().cart.items.every((item) => item.quantity === 1)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Add needed gear to bag' }));
    await screen.findByText('0 gear items added to your bag. 2 already in your bag.');
    expect(store.getState().cart.items).toHaveLength(2);
  });

  it('keeps the bag unchanged on a failed fetch and can retry the same checklist', async () => {
    let offline = true;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const slug = String(url).split('/').at(-1)!;
      if (offline && slug === 'source-flask') {
        throw new Error('Offline');
      }
      return response(productFor(slug));
    });
    const user = userEvent.setup();
    const { store } = renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    await user.click(screen.getByRole('button', { name: 'Add needed gear to bag' }));
    await screen.findByRole('alert');
    expect(store.getState().cart.items).toHaveLength(0);
    expect(screen.getByText('Day pack')).toBeDefined();

    offline = false;
    await user.click(screen.getByRole('button', { name: 'Add needed gear to bag' }));
    await screen.findByText('4 gear items added to your bag.');
    expect(store.getState().cart.items).toHaveLength(4);
  });

  it('reports unavailable defaults without silently selecting a different variant', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const product = productFor(String(url).split('/').at(-1)!);
      if (product.slug === 'source-flask') {
        product.variants[1]!.availableStock = 0;
      }
      return response(product);
    });
    const user = userEvent.setup();
    const { store } = renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    await user.click(screen.getByRole('button', { name: 'Add needed gear to bag' }));
    await screen.findByText(/Default option unavailable: source-flask/);
    expect(store.getState().cart.items).toHaveLength(3);
    expect(store.getState().cart.items.some((item) => item.productId === 'source-flask')).toBe(
      false,
    );
  });

  it('preserves an emptied checklist instead of reseeding removed items', async () => {
    const user = userEvent.setup();
    const view = renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    for (const button of screen.getAllByRole('button', { name: /^Remove / })) {
      await user.click(button);
    }
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    view.unmount();
    renderChecklist();
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByText('Your list is empty. Add an item below.')).toBeDefined();
  });

  it('recovers from corrupt saved data and reports storage failures', async () => {
    localStorage.setItem('wylderness-packing-checklists-v1', '{broken');
    const user = userEvent.setup();
    renderChecklist();
    expect(screen.getByRole('alert').textContent).toContain('could not be loaded');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    await user.click(screen.getByRole('button', { name: /Forest & day trails/ }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('storage is unavailable'),
    );
    expect(screen.getByText('Day pack')).toBeDefined();
  });
});
