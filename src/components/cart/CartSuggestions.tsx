import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCheck, FiPlus } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { addItem } from '../../redux/slices/cart-slice';
import { apiRequest, toApiError } from '../../lib/api-client';
import { createCartItem } from '../../features/cart/cart-item';
import { formatMoney } from '../../lib/currency';
import type {
  ProductDetail,
  ProductListResponse,
  ProductSummary,
} from '../../features/products/types';
import { GearImage } from '../products/ProductCard';

// Quick additions for the bag: gear from the same collections that is not already in it.
export function CartSuggestions() {
  const items = useAppSelector((state) => state.cart.items);
  const dispatch = useAppDispatch();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    apiRequest<ProductListResponse>('/products', { signal: controller.signal })
      .then((result) => setProducts(result.items))
      .catch(() => setProducts([]));

    return () => controller.abort();
  }, []);

  const inBag = new Set(items.map((item) => item.productId));
  const bagGroups = new Set(
    products.filter((product) => inBag.has(product.id)).map((product) => product.collectionGroup),
  );
  const suggestions = products
    .filter((product) => !inBag.has(product.id) && product.availability !== 'out_of_stock')
    .sort(
      (first, second) =>
        Number(bagGroups.has(second.collectionGroup)) -
        Number(bagGroups.has(first.collectionGroup)),
    )
    .slice(0, 6);

  async function add(product: ProductSummary) {
    setAdding(product.id);
    setMessage('');

    try {
      const detail = await apiRequest<ProductDetail>(
        `/products/${encodeURIComponent(product.slug)}`,
      );
      const available = detail.variants.filter(
        (variant) => variant.availableStock > 0 && variant.maxOrderQuantity > 0,
      );
      const variant =
        available.find((item) => item.id === detail.defaultVariantId) ??
        available.find((item) => item.options.color === detail.defaultColor) ??
        available[0];

      if (!variant) {
        setMessage(`${product.name} is sold out right now.`);
        return;
      }

      dispatch(addItem(createCartItem(detail, variant)));
      setAdded((current) => [...current, product.id]);
      setMessage(`Added ${product.name} (${variant.options.size}) to your bag.`);
    } catch (error) {
      setMessage(toApiError(error).message);
    } finally {
      setAdding(null);
    }
  }

  if (!suggestions.length) {
    return null;
  }

  return (
    <section aria-labelledby="cart-suggestions" className="mt-8 border-t border-line pt-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="label-mono">Before you go</p>
          <h2 id="cart-suggestions" className="mt-1 font-display text-lg font-medium">
            Add more for the trail
          </h2>
        </div>
        <Link to="/shop" className="quiet-link text-xs">
          Shop all
        </Link>
      </div>
      <p aria-live="polite" className="mb-3 text-sm text-pine empty:hidden">
        {message}
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {suggestions.map((product) => {
          const done = added.includes(product.id);

          return (
            <li key={product.id} className="card flex flex-col overflow-hidden">
              <Link to={`/product/${product.slug}`} className="block bg-accent-light">
                <GearImage
                  src={product.mainImageUrl}
                  alt={product.name}
                  className="aspect-square w-full object-contain p-2"
                />
              </Link>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <Link
                  to={`/product/${product.slug}`}
                  className="line-clamp-1 text-sm font-medium hover:text-pine"
                >
                  {product.name}
                </Link>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-deal">
                    {formatMoney(product.startingPriceMinor)}
                  </span>
                  <button
                    onClick={() => add(product)}
                    disabled={adding === product.id || done}
                    aria-label={`Add ${product.name} to bag`}
                    className="flex h-8 items-center gap-1 rounded-md border border-pine px-2.5 text-xs font-semibold text-pine hover:bg-pine hover:text-white disabled:border-line disabled:text-muted disabled:hover:bg-transparent"
                  >
                    {done ? <FiCheck aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
                    {done ? 'Added' : adding === product.id ? 'Adding…' : 'Add'}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
