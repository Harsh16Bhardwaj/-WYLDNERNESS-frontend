import { z } from 'zod';
import type { CartItem } from './types';

export const cartStorageKey = 'wylderness.cart.v1';
const itemSchema = z.object({
  productId: z.string().min(1).max(100),
  variantId: z.string().min(1).max(100),
  sku: z.string().min(1).max(100),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1).max(200),
  color: z.string().max(100),
  size: z.string().max(100),
  imageUrl: z.string().max(2000),
  priceMinor: z.number().int().nonnegative().safe(),
  compareAtPriceMinor: z.number().int().nonnegative().safe().nullable(),
  quantity: z.number().int().min(1).max(999),
  maxOrderQuantity: z.number().int().nonnegative().max(999),
});
const persistedSchema = z.object({
  items: z.array(itemSchema).max(100),
  couponCode: z.string().min(1).max(40).nullable(),
});

export function loadCart(): {
  items: CartItem[];
  couponCode: string | null;
} {
  try {
    const parsed = persistedSchema.safeParse(
      JSON.parse(localStorage.getItem(cartStorageKey) ?? 'null'),
    );
    if (
      parsed.success &&
      new Set(parsed.data.items.map((item) => item.variantId)).size === parsed.data.items.length
    ) {
      return parsed.data;
    }
  } catch {
    // Corrupt or blocked browser storage must not prevent opening the shop.
  }
  return {
    items: [],
    couponCode: null,
  };
}

export function saveCart(value: { items: CartItem[]; couponCode: string | null }) {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(value));
  } catch {
    /* The in-memory bag still works when browser storage is unavailable. */
  }
}
