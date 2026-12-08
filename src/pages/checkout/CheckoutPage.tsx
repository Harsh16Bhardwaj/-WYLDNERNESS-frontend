import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheck, FiTruck, FiLock } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { selectCanCheckout } from '../../redux/slices/cart-slice';
import { placeOrder } from '../../redux/slices/orders-slice';
import { AddressBook, AddressText } from '../../components/addresses/AddressBook';
import { CartItems } from '../../components/cart/CartItems';
import { CartSummary } from '../../components/cart/CartSummary';
import { formatMoney } from '../../lib/currency';

const stages = ['Delivery address', 'Delivery', 'Payment'];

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
      setAddressId(
        addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? '',
      );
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
      <section className="commerce-shell py-20 text-center">
        <h1 className="font-display text-3xl font-bold">A little gear comes first.</h1>
        <Link to="/shop" className="button-primary mt-7 inline-block">
          Explore the collection
        </Link>
      </section>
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

  return (
    <section className="commerce-shell pb-36 md:pb-12">
      <p className="eyebrow text-muted">THE LAST FEW STEPS / CHECKOUT</p>
      <h1 className="mb-8 mt-3 font-display text-4xl font-bold">A clear path to outside.</h1>
      <ol className="mb-10 grid grid-cols-3 gap-3">
        {stages.map((title, index) => (
          <li
            key={title}
            className={`border-t-2 pt-3 text-xs sm:text-sm ${index <= step ? 'border-pine text-pine' : 'border-line text-muted'}`}
            aria-current={index === step ? 'step' : undefined}
          >
            <span className="mb-2 block font-mono">
              {index < step ? <FiCheck /> : `0${index + 1}`}
            </span>
            <button disabled={index > step || pending} onClick={() => setStep(index)}>
              {title}
            </button>
          </li>
        ))}
      </ol>
      <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-14">
        <div>
          {step > 0 && selected && (
            <details className="mb-6 border border-line bg-white p-5">
              <summary className="cursor-pointer text-sm font-semibold">
                Delivery address / {selected.fullName}
              </summary>
              <div className="mt-4">
                <AddressText address={selected} />
                <button
                  className="mt-3 text-sm underline"
                  disabled={pending}
                  onClick={() => setStep(0)}
                >
                  Change address
                </button>
              </div>
            </details>
          )}
          <section hidden={step !== 0} aria-label="Delivery address stage">
            <h2 className="mb-5 font-display text-2xl font-bold">
              Where should the trail begin?
            </h2>
            <AddressBook selectedId={addressId} select={setAddressId} />
          </section>
          {step === 1 && (
            <section aria-label="Delivery stage">
              <h2 className="font-display text-2xl font-bold">
                Considered, from door to trail.
              </h2>
              <div className="my-5 border border-pine bg-lichen/10 p-5">
                <p className="flex items-center gap-2 font-semibold">
                  <FiTruck />
                  Standard delivery
                </p>
                <p className="mt-3 text-sm text-muted">
                  Fictional estimate: 3–5 working days. The assessment tracking demonstration
                  progresses in 20-second stages.
                </p>
                <p className="mt-3 text-sm">
                  {cart.quote?.deliveryChargeMinor
                    ? formatMoney(cart.quote.deliveryChargeMinor)
                    : 'Free standard delivery'}
                </p>
              </div>
              {selected && <AddressText address={selected} />}
              <CartItems compact readOnly />
            </section>
          )}
          {step === 2 && (
            <section aria-label="Payment stage">
              <h2 className="font-display text-2xl font-bold">One last, simple choice.</h2>
              <label className="my-6 flex items-start gap-3 border border-pine bg-white p-5">
                <input type="radio" name="payment" checked readOnly />
                <span>
                  <strong>Cash on Delivery</strong>
                  <span className="mt-2 block text-sm text-muted">
                    Fictional assessment purchase. No real payment is collected, and no actual
                    goods are shipped.
                  </span>
                </span>
              </label>
              <p className="mb-5 flex items-center gap-2 text-sm text-muted">
                <FiLock />
                No card, UPI or banking details required.
              </p>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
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
            <p role="alert" className="mt-6 border border-clay p-4 text-sm text-clay">
              {error.message}
            </p>
          )}
          <div className="mt-8 flex items-center justify-between gap-4">
            <button
              className="min-h-11 text-sm underline"
              disabled={pending}
              onClick={() => (step ? setStep((value) => value - 1) : navigate('/cart'))}
            >
              ← {step ? 'Back' : 'Back to bag'}
            </button>
            <button
              className="button-primary hidden md:block"
              disabled={!stageReady || pending}
              onClick={act}
            >
              {label}
            </button>
          </div>
        </div>
        <aside className="lg:sticky lg:top-6">
          <CartSummary />
        </aside>
      </div>
      <div className="commerce-bottom-bar md:hidden">
        <div>
          <p className="text-xs text-muted">Total payable</p>
          <strong className="text-pine">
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
