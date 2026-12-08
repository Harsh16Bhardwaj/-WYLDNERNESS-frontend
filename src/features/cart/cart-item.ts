import type { ProductDetail, ProductVariant } from '../products/types';
import type { CartItem } from './types';

// Product pages and packing lists create the same bag line from API-owned facts.
export function createCartItem(
  product: ProductDetail,
  variant: ProductVariant,
  quantity = 1,
): CartItem {
  return {
    productId: product.id,
    variantId: variant.id,
    sku: variant.sku,
    slug: product.slug,
    name: product.name,
    color: variant.options.color,
    size: variant.options.size,
    imageUrl: variant.primaryImageUrl,
    priceMinor: variant.priceMinor,
    compareAtPriceMinor: variant.compareAtPriceMinor,
    quantity,
    maxOrderQuantity: variant.maxOrderQuantity,
  };
}
