import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchOrder, fetchOrders } from '../../redux/slices/orders-slice';
import { OrderDetails } from '../../components/orders/OrderDetails';
import { GearImage } from '../../components/products/ProductCard';
import { LoadingState, PageState } from '../../components/PageState';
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
    return <LoadingState label="Loading your orders…" />;
  }
  if (historyStatus === 'failed') {
    return (
      <PageState
        title="Your orders couldn't be loaded"
        message={error?.message ?? 'Please try again.'}
        retry={() => void dispatch(fetchOrders())}
        state="missing"
      />
    );
  }

  return (
    <section>
      <h1 className="mb-6 font-display text-3xl font-medium">Your orders</h1>
      {!items.length && (
        <div className="card">
          <PageState
            compact
            state="empty"
            title="No orders yet"
            message="Your next trip starts with the right gear."
            action={{ to: '/shop', label: 'Shop gear' }}
          />
        </div>
      )}
      <div className="space-y-4">
        {items.map((order) => (
          <article key={order.id} className="card p-5 sm:p-6">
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
              <strong className="font-display text-lg text-deal">
                {formatMoney(order.payableMinor)}
              </strong>
            </div>
            <div className="my-5 flex gap-3 overflow-x-auto">
              {order.items.map((item) => (
                <GearImage
                  key={item.variantId}
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-lg bg-accent-light object-contain"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent-light px-3 py-1 text-sm font-semibold text-pine">
                <span className="h-2 w-2 rounded-full bg-pine" />
                {trackingLabels[order.tracking.status]}
              </span>
              <div className="flex gap-3">
                <Link className="button-secondary min-h-9 py-1.5" to={`/account/orders/${order.id}`}>
                  View Order
                </Link>
                <Link className="button-primary min-h-9 py-1.5" to={`/track/${order.trackingId}`}>
                  Track Order →
                </Link>
              </div>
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
      <LoadingState label="Loading your order…" />
    );
  }

  return (
    <section className={success ? 'commerce-shell py-12' : ''}>
      <OrderDetails order={selectedOrder} success={success} />
    </section>
  );
}
