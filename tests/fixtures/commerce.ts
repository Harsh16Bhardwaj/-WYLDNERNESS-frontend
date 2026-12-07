import type { CartItem, CartQuote } from '../../src/features/cart/types';
import type { Address } from '../../src/features/addresses/types';
import type { User } from '../../src/features/auth/auth-slice';
import type { Order, TrackingResponse } from '../../src/features/orders/types';

export const shopper: User = {
  id: 'shopper-1',
  firstName: 'Trail',
  lastName: 'Tester',
  name: 'Trail Tester',
  email: 'trail@example.com',
  createdAt: '2026-12-07T00:00:00.000Z',
  preferences: null,
  onboardingStatus: 'completed',
};
export const cartItem: CartItem = {
  productId: 'p-1',
  variantId: 'v-1',
  sku: 'WYLD-01-PIN-L',
  slug: 'trail-shell',
  name: 'Trail Shell',
  color: 'pine',
  size: 'L',
  imageUrl: '/shell.jpg',
  priceMinor: 600000,
  compareAtPriceMinor: 700000,
  quantity: 1,
  maxOrderQuantity: 5,
};
export const address: Address = {
  id: 'address-1',
  userId: shopper.id,
  label: 'home',
  fullName: shopper.name,
  phone: '9876543210',
  addressLine1: '14 Forest Road',
  addressLine2: '',
  landmark: '',
  city: 'Delhi',
  state: 'Delhi',
  postalCode: '110001',
  country: 'IN',
  isDefault: true,
};

export const cartQuote: CartQuote = {
  items: [
    {
      productId: cartItem.productId,
      variantId: cartItem.variantId,
      sku: cartItem.sku,
      slug: cartItem.slug,
      name: cartItem.name,
      color: cartItem.color,
      size: cartItem.size,
      imageUrl: cartItem.imageUrl,
      quantity: 1,
      originalUnitPriceMinor: 700000,
      unitPriceMinor: 600000,
      availableStock: 5,
      maxOrderQuantity: 5,
      collectionGroup: 'wear',
    },
  ],
  originalTotalMinor: 700000,
  subtotalMinor: 600000,
  productSavingsMinor: 100000,
  couponSavingsMinor: 0,
  deliveryChargeMinor: 0,
  totalSavingsMinor: 100000,
  payableMinor: 600000,
  appliedCoupon: null,
  issues: [],
  canCheckout: true,
  quoteToken: 'test-quote',
  expiresAt: new Date(Date.now() + 300_000).toISOString(),
};

export const order: Order = {
  id: 'WYLD-ORD-000001',
  trackingId: 'WYLD-TRK-000001',
  placedAt: '2026-12-07T00:00:00.000Z',
  items: [cartQuote.items[0]!],
  shippingAddress: address,
  originalTotalMinor: 700000,
  subtotalMinor: 600000,
  productSavingsMinor: 100000,
  couponSavingsMinor: 0,
  deliveryChargeMinor: 0,
  totalSavingsMinor: 100000,
  payableMinor: 600000,
  couponCode: null,
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  tracking: {
    trackingId: 'WYLD-TRK-000001',
    orderId: 'WYLD-ORD-000001',
    currentStage: 0,
    status: 'maharashtra_distributor',
    nextTransitionAt: '2026-12-07T00:00:20.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
    milestones: [
      {
        status: 'maharashtra_distributor',
        reachedAt: '2026-12-07T00:00:00.000Z',
      },
    ],
  },
};
export const tracking: TrackingResponse = {
  ...order.tracking,
  order,
  demoAdvanceEnabled: true,
  serverTime: '2026-12-07T00:00:00.000Z',
};
