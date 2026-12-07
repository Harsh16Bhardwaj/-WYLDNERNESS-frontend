import type { AddressSnapshot } from '../addresses/types';

export type TrackingStatus =
  | 'maharashtra_distributor'
  | 'delhi_transit'
  | 'delhi_distributor'
  | 'out_for_delivery'
  | 'delivered';

export interface TrackingRecord {
  trackingId: string;
  orderId: string;
  currentStage: number;
  status: TrackingStatus;
  nextTransitionAt: string | null;
  updatedAt: string;
  milestones: {
    status: TrackingStatus;
    reachedAt: string;
  }[];
}

export interface Order {
  id: string;
  trackingId: string;
  placedAt: string;
  items: {
    productId: string;
    variantId: string;
    sku: string;
    slug: string;
    name: string;
    color: string;
    size: string;
    imageUrl: string;
    quantity: number;
    originalUnitPriceMinor: number;
    unitPriceMinor: number;
  }[];
  shippingAddress: AddressSnapshot;
  originalTotalMinor: number;
  subtotalMinor: number;
  productSavingsMinor: number;
  couponSavingsMinor: number;
  deliveryChargeMinor: number;
  totalSavingsMinor: number;
  payableMinor: number;
  couponCode: string | null;
  paymentMethod: 'cod';
  paymentStatus: 'pending';
  tracking: TrackingRecord;
}

export interface TrackingResponse extends TrackingRecord {
  order: Order;
  demoAdvanceEnabled: boolean;
  serverTime: string;
}

export interface PlaceOrderRequest {
  items: {
    variantId: string;
    quantity: number;
  }[];
  addressId: string;
  couponCode?: string;
  paymentMethod: 'cod';
  idempotencyKey: string;
  quoteToken: string;
}
