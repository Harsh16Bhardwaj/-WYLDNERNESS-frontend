import { Link } from 'react-router-dom';

export function HelpPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="font-display text-4xl font-semibold tracking-tight">
        A little help for the trail.
      </h1>
      <div className="mt-9 space-y-6">
        <details className="border-b border-line pb-5">
          <summary className="cursor-pointer font-semibold">
            Need help with your account?
          </summary>
          <p className="mt-4 leading-relaxed text-muted">
            You can recover your account using a six-digit email code.{' '}
            <Link to="/forgot-password" className="underline">
              Reset your password
            </Link>{' '}
            or{' '}
            <Link to="/login" className="underline">
              sign in
            </Link>
            .
          </p>
        </details>
        <details className="border-b border-line pb-5">
          <summary className="cursor-pointer font-semibold">
            How do I choose a size or colour?
          </summary>
          <p className="mt-4 leading-relaxed text-muted">
            Open a product to explore its colour gallery and available sizes or capacities.
            Images show representative sizes; stock is shown for the selected SKU.
          </p>
        </details>
        <details className="border-b border-line pb-5">
          <summary className="cursor-pointer font-semibold">
            About launch prices and reviews
          </summary>
          <p className="mt-4 leading-relaxed text-muted">
            WYLDERNESS is a fictional assessment store. Launch reference prices, product
            specifications, policies and sample reviews are demonstration content. Sample
            reviews are not verified purchases.
          </p>
        </details>
      </div>
      <Link to="/shop" className="button-primary mt-9">
        Explore Gear
      </Link>
    </section>
  );
}
