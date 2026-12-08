import type { RequestStatus } from '../products/types';

export interface CartItem {
  productId: string;
  variantId: string;
  sku: string;
  slug: string;
  name: string;
  color: string;
  size: string;
  imageUrl: string;
  priceMinor: number;
  compareAtPriceMinor: number | null;
  quantity: number;
  maxOrderQuantity: number;
}

export interface CartIssue {
  code: string;
  message: string;
  variantId?: string;
}

export interface QuoteItem {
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
  availableStock: number;
  maxOrderQuantity: number;
  collectionGroup: string;
}

export interface CartQuote {
  items: QuoteItem[];
  originalTotalMinor: number;
  subtotalMinor: number;
  productSavingsMinor: number;
  couponSavingsMinor: number;
  deliveryChargeMinor: number;
  totalSavingsMinor: number;
  payableMinor: number;
  appliedCoupon: string | null;
  issues: CartIssue[];
  canCheckout: boolean;
  quoteToken: string;
  expiresAt: string;
}

export interface CartState {
  items: CartItem[];
  couponCode: string | null;
  revision: number;
  quote: CartQuote | null;
  quoteStatus: RequestStatus;
  quoteError: string | null;
  quoteRequestId: string | null;
  quotedRevision: number | null;
}

export interface CouponOffer {
  code: string;
  eligible: boolean;
  savingsMinor: number;
  reason: string | null;
  coupon: {
    title: string;
    description: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minSubtotalMinor: number;
    maxDiscountMinor: number | null;
    expiresAt: string;
    collectionGroups: string[];
    customerType: 'all' | 'new' | 'returning';
  } | null;
}
