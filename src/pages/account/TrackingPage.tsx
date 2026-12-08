import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiRefreshCw } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { advanceTracking, clearTracking, fetchTracking } from '../../redux/slices/orders-slice';
import { TrackingTimeline, trackingLabels } from '../../components/orders/TrackingTimeline';
import { AddressText } from '../../components/addresses/AddressBook';
import { GearImage } from '../../components/products/ProductCard';
import { PageState } from '../../components/PageState';

export function TrackingPage() {
  const { trackingId = '' } = useParams();
  const { tracking, trackingStatus, advancing, trackingError } = useAppSelector(
    (state) => state.orders,
  );
  const userId = useAppSelector((state) => state.auth.user?.id);
  const dispatch = useAppDispatch();
  const [now, setNow] = useState(Date.now());
  const [clockOffset, setClockOffset] = useState(0);
  const delivered = tracking?.trackingId === trackingId && tracking.currentStage === 4;

  useEffect(() => {
    dispatch(clearTracking());
    const request = dispatch(fetchTracking(trackingId));
    return () => {
      request.abort();
      dispatch(clearTracking());
    };
  }, [dispatch, trackingId, userId]);

  useEffect(() => {
    if (delivered) {
      return;
    }
    const timer = setInterval(() => {
      void dispatch(fetchTracking(trackingId));
    }, 5000);
    return () => clearInterval(timer);
  }, [dispatch, trackingId, delivered]);

  useEffect(() => {
    if (delivered) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [delivered]);

  useEffect(() => {
    if (tracking) {
      setClockOffset(Date.parse(tracking.serverTime) - Date.now());
    }
  }, [tracking]);

  if (!tracking || tracking.trackingId !== trackingId) {
    return (
      <PageState
        title={trackingError ? 'Tracking is unavailable' : 'Finding your delivery…'}
        message={trackingError ?? 'Loading the persisted demonstration timeline.'}
        retry={trackingError ? () => void dispatch(fetchTracking(trackingId)) : undefined}
      />
    );
  }

  const countdown = tracking.nextTransitionAt
    ? Math.max(
        0,
        Math.ceil((Date.parse(tracking.nextTransitionAt) - now - clockOffset) / 1000),
      )
    : 0;

  return (
    <section className="commerce-shell">
      <p className="eyebrow text-pine">SIMULATED DELIVERY — ASSESSMENT DEMONSTRATION</p>
      <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
        {delivered ? 'Adventure, delivered.' : 'From the warehouse to your wild.'}
      </h1>
      <div className="my-6 flex flex-wrap gap-4 font-mono text-xs text-muted">
        <p>{tracking.trackingId}</p>
        <Link to={`/account/orders/${tracking.orderId}`} className="underline">
          {tracking.orderId}
        </Link>
      </div>
      <div className="my-8 border border-line bg-white px-5 py-8 sm:px-8">
        <p className="mb-8 text-lg font-semibold text-pine" role="status">
          {trackingLabels[tracking.status]}
        </p>
        <TrackingTimeline record={tracking} />
        <div className="mt-9 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-6">
          <p className="text-sm text-muted">
            {delivered
              ? 'All demonstration milestones are complete.'
              : countdown > 0
                ? `Next simulated transition in ${countdown}s`
                : 'Waiting for the next server reconciliation…'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              className="flex min-h-11 items-center gap-2 border border-control px-4 text-sm"
              disabled={trackingStatus === 'loading' || advancing}
              onClick={() => void dispatch(fetchTracking(trackingId))}
            >
              <FiRefreshCw />
              Refresh Status
            </button>
            {tracking.demoAdvanceEnabled && (
              <button
                className="button-primary"
                disabled={advancing || delivered}
                onClick={() =>
                  void dispatch(
                    advanceTracking({
                      id: trackingId,
                      expectedStage: tracking.currentStage,
                    }),
                  )
                }
              >
                {advancing ? 'Advancing…' : 'Advance 20 seconds'}
              </button>
            )}
          </div>
        </div>
        {trackingError && (
          <p role="alert" className="mt-5 text-sm text-clay">
            {trackingError}
          </p>
        )}
        <p className="mt-5 text-xs leading-relaxed text-muted">
          A fixed fictional Maharashtra–Delhi route. No courier, GPS location or actual
          shipment is connected. Automatic status is checked every five seconds; the demo
          button sends a real POST request to the backend.
        </p>
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-5 font-display text-xl font-bold">Along for the journey.</h2>
          <ul className="space-y-4">
            {tracking.order.items.map((item) => (
              <li key={item.variantId} className="flex items-center gap-4">
                <GearImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 bg-paper/40 object-contain"
                />
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="mt-2 text-xs capitalize text-muted">
                    {item.color} / {item.size} · Qty {item.quantity}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="border border-line bg-white p-6">
          <h2 className="mb-5 font-display text-xl font-bold">The destination.</h2>
          <AddressText address={tracking.order.shippingAddress} />
          <Link
            to={`/account/orders/${tracking.orderId}`}
            className="mt-6 inline-block text-sm underline"
          >
            View complete order →
          </Link>
        </section>
      </div>
    </section>
  );
}
