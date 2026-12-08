import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchOrder, fetchOrders } from '../../redux/slices/orders-slice';
import { OrderDetails } from '../../components/orders/OrderDetails';
import { GearImage } from '../../components/products/ProductCard';
import { PageState } from '../../components/PageState';
import { formatMoney } from '../../lib/currency';
import { trackingLabels } from '../../components/orders/TrackingTimeline';

export function OrdersPage() {
  const { items, historyStatus, error } = useAppSelector((state) => state.orders);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const dispatch = useAppDispatch();
  useEffect(() => {
    const request = dispatch(fetchOrders());
    return () => request.abort();
  }, [dispatch, userId]);

  if (historyStatus === 'loading' || historyStatus === 'idle') {
    return (
      <PageState title="Finding your expeditions…" message="Loading your order history." />
    );
  }
  if (historyStatus === 'failed') {
    return (
      <PageState
        title="Your orders couldn't be loaded"
        message={error?.message ?? 'Please try again.'}
        retry={() => void dispatch(fetchOrders())}
      />
    );
  }

  return (
    <section>
      <p className="eyebrow text-muted">YOUR FIELD RECORD</p>
      <h1 className="mb-3 mt-3 font-display text-3xl font-bold">
        Every adventure starts somewhere.
      </h1>
      <p className="mb-8 text-sm text-muted">
        Your purchase snapshots, saved for the journey.
      </p>
      {!items.length && (
        <div className="border border-line bg-white p-8">
          <p className="mb-5 text-muted">No orders yet. The next outside is waiting.</p>
          <Link className="button-primary inline-block" to="/shop">
            Explore gear
          </Link>
        </div>
      )}
      <div className="space-y-6">
        {items.map((order) => (
          <article key={order.id} className="border border-line bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <h2 className="font-mono text-sm">{order.id}</h2>
                <p className="mt-2 text-xs text-muted">
                  {new Date(order.placedAt).toLocaleDateString('en-IN', {
                    dateStyle: 'medium',
                  })}{' '}
                  · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                </p>
              </div>
              <strong className="font-display text-lg text-pine">
                {formatMoney(order.payableMinor)}
              </strong>
            </div>
            <div className="my-5 flex gap-3 overflow-x-auto">
              {order.items.map((item) => (
                <GearImage
                  key={item.variantId}
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 bg-paper/40 object-contain"
                />
              ))}
            </div>
            <p className="text-sm font-semibold text-pine">
              {trackingLabels[order.tracking.status]}
            </p>
            <p className="mt-2 text-xs text-muted">
              Simulated delivery — assessment demonstration
            </p>
            <div className="mt-5 flex gap-6 text-sm">
              <Link className="underline" to={`/account/orders/${order.id}`}>
                View Order
              </Link>
              <Link
                className="font-semibold text-pine underline"
                to={`/track/${order.trackingId}`}
              >
                Track Order →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function OrderPage({ success = false }: { success?: boolean }) {
  const { orderId = '' } = useParams();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const { selectedOrder, orderStatus, error } = useAppSelector((state) => state.orders);
  const dispatch = useAppDispatch();

  useEffect(() => {
    const request = dispatch(fetchOrder(orderId));
    return () => request.abort();
  }, [dispatch, orderId, userId]);

  if (orderStatus === 'failed') {
    return (
      <PageState
        title="This order couldn't be loaded"
        message={error?.message ?? 'Please try again.'}
        retry={() => void dispatch(fetchOrder(orderId))}
      />
    );
  }
  if (!selectedOrder || selectedOrder.id !== orderId || orderStatus !== 'succeeded') {
    return (
      <PageState
        title="Your expedition details…"
        message="Loading the saved purchase snapshot."
      />
    );
  }

  return (
    <section className={success ? 'commerce-shell py-12' : ''}>
      <OrderDetails order={selectedOrder} success={success} />
    </section>
  );
}
