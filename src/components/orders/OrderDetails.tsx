import { Link } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import type { Order } from '../../features/orders/types';
import { GearImage } from '../products/ProductCard';
import { AddressText } from '../addresses/AddressBook';
import { CartPriceBreakdown } from '../cart/CartSummary';
import { formatMoney } from '../../lib/currency';

// Items scroll inside their own panel so tracking, delivery and the summary stay in view.
export function OrderDetails({ order, success = false }: { order: Order; success?: boolean }) {
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {success && (
            <FiCheckCircle size={40} className="confirmation-check shrink-0 text-pine" />
          )}
          <div>
            <p className="label-mono">{success ? 'Order confirmed' : 'Order details'}</p>
            <h1 className="mt-1 font-display text-2xl font-medium sm:text-3xl">
              {success ? 'Your next adventure is on its way.' : 'The details of your expedition.'}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-muted">
          <p>ORDER / {order.id}</p>
          <p>TRACKING / {order.trackingId}</p>
          <p>{new Date(order.placedAt).toLocaleString('en-IN')}</p>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Items" className="card">
          <h2 className="border-b border-line px-5 py-3 text-sm font-semibold">
            {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
          </h2>
          <ul className="max-h-[calc(100dvh-16rem)] divide-y divide-line overflow-y-auto px-5">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex gap-4 py-4">
                <GearImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-md bg-accent-light object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display font-medium">{item.name}</p>
                  <p className="mt-1 text-xs capitalize text-muted">
                    {item.color} / {item.size} · Qty {item.quantity}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-deal">
                    {formatMoney(item.unitPriceMinor * item.quantity)}{' '}
                    <del className="ml-1 text-xs font-normal text-muted">
                      {formatMoney(item.originalUnitPriceMinor * item.quantity)}
                    </del>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <aside className="space-y-4">
          <div className="flex gap-3">
            <Link className="button-primary flex-1" to={`/track/${order.trackingId}`}>
              Track order →
            </Link>
            <Link className="button-secondary" to="/account/orders">
              All orders
            </Link>
          </div>
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold">Delivering to</h2>
            <AddressText address={order.shippingAddress} />
            <p className="mt-3 border-t border-line pt-3 text-sm">
              Cash on delivery · Pay when it arrives
            </p>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold">Purchase summary</h2>
            <CartPriceBreakdown totals={order} />
            {order.couponCode && (
              <p className="mt-3 text-xs text-pine">Offer applied: {order.couponCode}</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
