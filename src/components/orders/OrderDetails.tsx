import { Link } from 'react-router-dom';
import { FiCheckCircle } from 'react-icons/fi';
import type { Order } from '../../features/orders/types';
import { GearImage } from '../products/ProductCard';
import { AddressText } from '../addresses/AddressBook';
import { CartPriceBreakdown } from '../cart/CartSummary';
import { formatMoney } from '../../lib/currency';

export function OrderDetails({ order, success = false }: { order: Order; success?: boolean }) {
  return (
    <div>
      {success && (
        <div className="mb-10">
          <FiCheckCircle size={54} className="confirmation-check mb-6 text-pine" />
          <p className="eyebrow text-pine">ORDER CONFIRMED</p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-bold sm:text-5xl">
            Your next adventure is on its way.
          </h1>
          <p className="mt-5 text-sm text-muted">
            A fictional purchase, ready for your assessment tracking demonstration.
          </p>
        </div>
      )}
      {!success && (
        <h1 className="mb-6 font-display text-3xl font-bold">
          The details of your expedition.
        </h1>
      )}
      <div className="mb-8 flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-5 font-mono text-xs">
        <p>ORDER / {order.id}</p>
        <p>TRACKING / {order.trackingId}</p>
        <p>{new Date(order.placedAt).toLocaleString('en-IN')}</p>
      </div>
      <div className="grid items-start gap-9 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.variantId} className="flex gap-5 py-5">
                <GearImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-24 w-24 shrink-0 bg-paper/40 object-contain"
                />
                <div>
                  <p className="font-display font-semibold">{item.name}</p>
                  <p className="my-2 text-xs capitalize text-muted">
                    {item.color} / {item.size} · Qty {item.quantity}
                  </p>
                  <p className="text-sm font-semibold text-pine">
                    {formatMoney(item.unitPriceMinor * item.quantity)}{' '}
                    <del className="ml-2 text-xs font-normal text-muted">
                      {formatMoney(item.originalUnitPriceMinor * item.quantity)}
                    </del>
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted">{item.sku}</p>
                </div>
              </li>
            ))}
          </ul>
          <section className="mt-7 border-t border-line pt-6">
            <h2 className="mb-4 font-display font-semibold">Delivery destination</h2>
            <AddressText address={order.shippingAddress} />
            <p className="mt-5 text-sm">Cash on Delivery · Payment pending</p>
            <p className="mt-2 text-xs text-muted">
              No real payment or physical fulfilment occurs.
            </p>
          </section>
        </div>
        <aside className="border border-line bg-white p-6">
          <h2 className="mb-6 font-display text-xl font-bold">Purchase-time summary</h2>
          <CartPriceBreakdown totals={order} />
          {order.couponCode && (
            <p className="mt-4 text-xs text-pine">Offer applied: {order.couponCode}</p>
          )}
        </aside>
      </div>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link className="button-primary" to={`/track/${order.trackingId}`}>
          Track Order →
        </Link>
        <Link
          className="inline-flex min-h-12 items-center border border-control px-5 text-sm"
          to="/account/orders"
        >
          View Orders
        </Link>
        <Link className="inline-flex min-h-12 items-center px-3 text-sm underline" to="/shop">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
