import { Link } from 'react-router-dom';

export function PageState({
  title,
  message,
  retry,
}: {
  title: string;
  message: string;
  retry?: () => void;
}) {
  return (
    <section className="mx-auto max-w-xl px-6 py-24 text-center" aria-live="polite">
      <p className="eyebrow mb-4 text-rust">WYLDERNESS</p>
      <h1 className="mb-4 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mb-6 text-muted">{message}</p>
      {retry ? (
        <button className="button-primary" onClick={retry}>
          Try again
        </button>
      ) : (
        <Link className="button-secondary" to="/">
          Back to home
        </Link>
      )}
    </section>
  );
}
