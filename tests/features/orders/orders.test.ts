import { describe, expect, it } from 'vitest';
import reducer, {
  fetchTracking,
  advanceTracking,
  fetchOrders,
} from '../../../src/features/orders/orders-slice';
import addresses, { fetchAddresses } from '../../../src/features/addresses/addresses-slice';
import { sessionReceived, logout } from '../../../src/features/auth/auth-slice';
import { tracking, shopper, order, address } from '../../fixtures/commerce';

describe('private commerce state and tracking races', () => {
  it('does not let a slower poll overwrite a manual progression response', () => {
    let state = reducer(undefined, fetchTracking.pending('poll', tracking.trackingId));
    const input = {
      id: tracking.trackingId,
      expectedStage: 0,
    };
    state = reducer(state, advanceTracking.pending('advance', input));
    state = reducer(
      state,
      advanceTracking.fulfilled(
        {
          ...tracking,
          currentStage: 1,
          status: 'delhi_transit',
        },
        'advance',
        input,
      ),
    );
    state = reducer(state, fetchTracking.fulfilled(tracking, 'poll', tracking.trackingId));
    expect(state.tracking?.currentStage).toBe(1);
  });

  it('uses the latest backend state from a manual stage conflict', () => {
    const input = {
      id: tracking.trackingId,
      expectedStage: 0,
    };
    let state = reducer(undefined, advanceTracking.pending('advance', input));
    state = reducer(
      state,
      advanceTracking.rejected(null, 'advance', input, {
        message: 'Already advanced.',
        latest: {
          ...tracking,
          currentStage: 1,
          status: 'delhi_transit',
        },
      }),
    );
    expect(state.tracking?.currentStage).toBe(1);
    expect(state.advancing).toBe(false);
  });

  it('clears private addresses/orders and ignores late responses after changing accounts', () => {
    let state = reducer(undefined, fetchOrders.pending('history', undefined));
    let saved = addresses(undefined, fetchAddresses.pending('addresses', undefined));
    state = reducer(
      state,
      sessionReceived({
        ...shopper,
        id: 'another-shopper',
      }),
    );
    saved = addresses(saved, logout.pending('logout', undefined));
    state = reducer(state, fetchOrders.fulfilled([order], 'history', undefined));
    saved = addresses(saved, fetchAddresses.fulfilled([address], 'addresses', undefined));
    expect(state.items).toEqual([]);
    expect(saved.items).toEqual([]);
  });
});
