import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiLock, FiTruck } from 'react-icons/fi';
import { GiCash } from 'react-icons/gi';
import { PageState } from '../../components/PageState';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { selectCanCheckout } from '../../redux/slices/cart-slice';
import { placeOrder } from '../../redux/slices/orders-slice';
import { AddressBook, AddressText } from '../../components/addresses/AddressBook';
import { CartItems } from '../../components/cart/CartItems';
import { CartSummary } from '../../components/cart/CartSummary';
import { formatMoney } from '../../lib/currency';

const stages = ['Address', 'Delivery', 'Payment'];

export function CheckoutPage() {
  const [step, setStep] = useState(0);
  const [addressId, setAddressId] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const cart = useAppSelector((state) => state.cart);
  const addresses = useAppSelector((state) => state.addresses.items);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const canCheckout = useAppSelector(selectCanCheckout);
  const { creationStatus, error } = useAppSelector((state) => state.orders);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const attempt = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);
  const pending = creationStatus === 'loading';
  const selected = addresses.find((address) => address.id === addressId);

  useEffect(() => {
    if (!addresses.some((address) => address.id === addressId)) {
      setAddressId(addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? '');
    }
  }, [addresses, addressId]);

  useEffect(() => {
    setStep(0);
    setConfirmed(false);
    attempt.current = null;
  }, [userId]);
  useEffect(() => {
    setConfirmed(false);
  }, [cart.revision, addressId]);

  async function submit() {
    if (
      !canCheckout ||
      !selected ||
      !cart.quote ||
      !confirmed ||
      pending ||
      Date.parse(cart.quote.expiresAt) <= Date.now()
    ) {
      return;
    }
    const items = cart.items.map(({ variantId, quantity }) => ({
      variantId,
      quantity,
    }));
    const fingerprint = JSON.stringify({
      items,
      addressId,
      couponCode: cart.couponCode,
      userId,
    });
    // Keep the same key when retrying an identical purchase after a network failure.
    if (attempt.current?.fingerprint !== fingerprint) {
      attempt.current = {
        fingerprint,
        key: crypto.randomUUID(),
      };
    }

    try {
      const order = await dispatch(
        placeOrder({
          items,
          addressId,
          ...(cart.couponCode ? { couponCode: cart.couponCode } : {}),
          paymentMethod: 'cod',
          idempotencyKey: attempt.current.key,
          quoteToken: cart.quote.quoteToken,
        }),
      ).unwrap();
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch {
      // A failed order preserves all bag lines; the current quote is refreshed for retry.
    }
  }

  if (!cart.items.length && !pending) {
    return (
      <div className="h-full overflow-y-auto">
        <PageState
          state="empty"
          title="A little gear comes first."
          message="Your bag is empty, so there’s nothing to check out yet."
          action={{ to: '/shop', label: 'Shop gear' }}
        />
      </div>
    );
  }

  let stageReady = Boolean(selected);
  if (step === 1) {
    stageReady = canCheckout && Boolean(selected);
  } else if (step === 2) {
    stageReady = canCheckout && Boolean(selected) && confirmed;
  }

  let label = 'Continue →';
  if (step === 2) {
    label = pending ? 'Placing your order…' : 'Place COD order';
  }
  const act = () => {
    if (step < 2) {
      setStep((value) => value + 1);
    } else {
      void submit();
    }
  };
  const back = () => (step ? setStep((value) => value - 1) : navigate('/cart'));

  // One screen: the step content and the summary scroll inside their own panels.
  return (
    <section className="mx-auto flex h-full max-w-7xl flex-col px-4 pt-4 sm:px-6 lg:px-8">
      <ol className="mx-auto mb-5 flex w-full max-w-md items-center" aria-label="Checkout steps">
        {stages.map((title, index) => (
          <li
            key={title}
            className={`flex items-center ${index < stages.length - 1 ? 'flex-1' : ''}`}
            aria-current={index === step ? 'step' : undefined}
          >
            <button
              disabled={index > step || pending}
              onClick={() => setStep(index)}
              className="flex items-center gap-2 text-xs font-semibold sm:text-sm"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs ${index <= step ? 'border-pine bg-pine text-white' : 'border-control text-muted'}`}
              >
                {index < step ? <FiCheck aria-hidden="true" /> : index + 1}
              </span>
              <span className={index <= step ? 'text-ink' : 'text-muted'}>{title}</span>
            </button>
            {index < stages.length - 1 && (
              <span
                className={`mx-2 h-0.5 flex-1 rounded-full ${index < step ? 'bg-pine' : 'bg-line'}`}
              />
            )}
          </li>
        ))}
      </ol>
      <div className="grid min-h-0 flex-1 gap-6 md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto pb-4 pr-1">
            <section hidden={step !== 0} aria-label="Delivery address stage">
              <h1 className="mb-4 font-display text-xl font-medium">Delivery address</h1>
              <AddressBook selectedId={addressId} select={setAddressId} />
            </section>
            {step === 1 && (
              <section aria-label="Delivery stage" className="space-y-4">
                <h1 className="font-display text-xl font-medium">Delivery</h1>
                {selected && (
                  <div className="card flex items-start justify-between gap-4 p-4">
                    <AddressText address={selected} />
                    <button
                      className="shrink-0 text-sm font-semibold text-pine underline"
                      disabled={pending}
                      onClick={() => setStep(0)}
                    >
                      Change
                    </button>
                  </div>
                )}
                <div className="card flex items-center gap-4 border-pine bg-accent-light p-4">
                  <FiTruck size={22} className="shrink-0 text-pine" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="font-semibold">Standard delivery · 3–5 working days</p>
                  </div>
                  <strong className="text-deal">
                    {cart.quote?.deliveryChargeMinor
                      ? formatMoney(cart.quote.deliveryChargeMinor)
                      : 'Free'}
                  </strong>
                </div>
                <CartItems compact readOnly />
              </section>
            )}
            {step === 2 && (
              <section aria-label="Payment stage" className="space-y-4">
                <h1 className="font-display text-xl font-medium">Payment</h1>
                <label className="card flex items-center gap-4 border-pine p-4">
                  <input type="radio" name="payment" checked readOnly />
                  <GiCash size={24} className="text-pine" aria-hidden="true" />
                  <span>
                    <strong className="block">Cash on Delivery</strong>
                    <span className="text-sm text-muted">Pay when your order arrives.</span>
                  </span>
                </label>
                <p className="flex items-center gap-2 text-sm text-muted">
                  <FiLock aria-hidden="true" />
                  No card or UPI details needed.
                </p>
                <label className="flex items-start gap-3 rounded-lg bg-accent-light p-4 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={confirmed}
                    disabled={pending}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />
                  <span>
                    I have reviewed the delivery address, products and final payable amount.
                  </span>
                </label>
              </section>
            )}
            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-clay p-4 text-sm text-clay">
                {error.message}
              </p>
            )}
          </div>
          <div className="hidden items-center justify-between gap-4 border-t border-line py-4 md:flex">
            <button
              className="flex min-h-11 items-center gap-2 text-sm font-medium"
              disabled={pending}
              onClick={back}
            >
              <FiArrowLeft aria-hidden="true" /> {step ? 'Back' : 'Back to bag'}
            </button>
          </div>
        </div>
        <aside className="hidden min-h-0 flex-col pb-4 md:flex">
          <CartSummary
            action={
              <button
                className="button-primary min-h-12 w-full"
                disabled={!stageReady || pending}
                onClick={act}
              >
                {label}
              </button>
            }
          />
        </aside>
      </div>
      <details className="-mx-4 border-t border-line bg-canvas px-4 pt-3 md:hidden">
        <summary className="cursor-pointer text-sm font-semibold">Price breakdown</summary>
        <div className="mt-3 max-h-[40dvh] overflow-y-auto">
          <CartSummary />
        </div>
      </details>
      <div className="-mx-4 flex items-center justify-between gap-3 bg-canvas px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:hidden">
        <button
          aria-label={step ? 'Back' : 'Back to bag'}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-control"
          disabled={pending}
          onClick={back}
        >
          <FiArrowLeft aria-hidden="true" />
        </button>
        <div className="flex-1">
          <p className="text-xs text-muted">Total payable</p>
          <strong className="font-display text-deal">
            {cart.quote ? formatMoney(cart.quote.payableMinor) : 'Updating…'}
          </strong>
        </div>
        <button className="button-primary" disabled={!stageReady || pending} onClick={act}>
          {label}
        </button>
      </div>
    </section>
  );
}
