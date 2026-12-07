// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import reducer, {
  addItem,
  setQuantity,
  removePurchasedItems,
  fetchCartQuote,
  setCoupon,
  acceptQuotePrices,
  selectCanCheckout,
  selectCartItemCount,
  selectCartSubtotal,
  selectCartProductSavings,
} from '../../../src/features/cart/cart-slice';
import { loadCart, saveCart, cartStorageKey } from '../../../src/features/cart/storage';
import { sessionReceived, logout } from '../../../src/features/auth/auth-slice';
import { cartItem, cartQuote, shopper } from '../../fixtures/commerce';

afterEach(() => localStorage.clear());

describe('shared bag state', () => {
  it('merges identical variants, keeps different variants separate and derives totals', () => {
    let cart = reducer(undefined, addItem(cartItem));
    cart = reducer(cart, addItem(cartItem));
    cart = reducer(
      cart,
      addItem({
        ...cartItem,
        variantId: 'v-2',
        size: 'M',
      }),
    );
    expect(cart.items).toHaveLength(2);
    expect(cart.items[0]!.quantity).toBe(2);
    expect(selectCartItemCount({ cart })).toBe(3);
    expect(selectCartSubtotal({ cart })).toBe(1800000);
    expect(selectCartProductSavings({ cart })).toBe(300000);
  });

  it('does not increase past a known limit or silently shrink a problematic line', () => {
    let cart = reducer(
      undefined,
      addItem({
        ...cartItem,
        quantity: 5,
      }),
    );
    cart = reducer(
      cart,
      addItem({
        ...cartItem,
        maxOrderQuantity: 2,
      }),
    );
    expect(cart.items[0]!.quantity).toBe(5);
    cart = reducer(
      cart,
      setQuantity({
        variantId: 'v-1',
        quantity: 6,
      }),
    );
    expect(cart.items[0]!.quantity).toBe(5);
    cart = reducer(
      cart,
      setQuantity({
        variantId: 'v-1',
        quantity: 2,
      }),
    );
    expect(cart.items[0]!.quantity).toBe(2);
  });

  it('removes only purchased quantities and preserves additions made during checkout', () => {
    let cart = reducer(undefined, addItem(cartItem));
    cart = reducer(cart, addItem(cartItem));
    cart = reducer(
      cart,
      addItem({
        ...cartItem,
        variantId: 'v-2',
      }),
    );
    cart = reducer(
      cart,
      removePurchasedItems([
        {
          variantId: 'v-1',
          quantity: 1,
        },
      ]),
    );
    expect(cart.items.map((item) => item.quantity)).toEqual([1, 1]);
  });

  it('ignores a quote from an older bag revision or request and requires price acceptance', () => {
    let cart = reducer(undefined, addItem(cartItem));
    const revision = cart.revision;
    cart = reducer(cart, fetchCartQuote.pending('old', undefined));
    cart = reducer(cart, setCoupon('SUMMIT500'));
    cart = reducer(
      cart,
      fetchCartQuote.fulfilled(
        {
          quote: cartQuote,
          revision,
        },
        'old',
        undefined,
      ),
    );
    expect(cart.quote).toBeNull();
    cart = reducer(cart, fetchCartQuote.pending('new', undefined));
    cart = reducer(
      cart,
      fetchCartQuote.fulfilled(
        {
          quote: {
            ...cartQuote,
            items: [
              {
                ...cartQuote.items[0]!,
                unitPriceMinor: 610000,
              },
            ],
          },
          revision: cart.revision,
        },
        'new',
        undefined,
      ),
    );
    expect(selectCanCheckout({ cart })).toBe(false);
    cart = reducer(cart, acceptQuotePrices());
    expect(cart.items[0]!.priceMinor).toBe(610000);
    expect(cart.quote).toBeNull();
    expect(selectCanCheckout({ cart })).toBe(false);
  });

  it('keeps the bag and coupon through authentication while invalidating account eligibility', () => {
    let cart = reducer(undefined, addItem(cartItem));
    cart = reducer(cart, setCoupon('FIRSTTRAIL'));
    cart = reducer(cart, fetchCartQuote.pending('quote', undefined));
    cart = reducer(
      cart,
      fetchCartQuote.fulfilled(
        {
          quote: cartQuote,
          revision: cart.revision,
        },
        'quote',
        undefined,
      ),
    );
    expect(selectCanCheckout({ cart })).toBe(true);
    cart = reducer(cart, sessionReceived(shopper));
    cart = reducer(cart, logout.fulfilled(undefined, 'logout', undefined));
    expect(cart.items).toHaveLength(1);
    expect(cart.couponCode).toBe('FIRSTTRAIL');
    expect(cart.quote).toBeNull();
  });

  it('restores only validated persisted bag data and handles corrupt or duplicate records', () => {
    saveCart({
      items: [cartItem],
      couponCode: 'SUMMIT500',
    });
    expect(loadCart().items).toEqual([cartItem]);
    expect(Object.keys(JSON.parse(localStorage.getItem(cartStorageKey)!))).toEqual([
      'items',
      'couponCode',
    ]);
    localStorage.setItem(cartStorageKey, '{broken');
    expect(loadCart().items).toEqual([]);
    localStorage.setItem(
      cartStorageKey,
      JSON.stringify({
        items: [
          {
            ...cartItem,
            quantity: -1,
          },
        ],
        couponCode: null,
      }),
    );
    expect(loadCart().items).toEqual([]);
    localStorage.setItem(
      cartStorageKey,
      JSON.stringify({
        items: [cartItem, cartItem],
        couponCode: null,
      }),
    );
    expect(loadCart().items).toEqual([]);
  });
});
