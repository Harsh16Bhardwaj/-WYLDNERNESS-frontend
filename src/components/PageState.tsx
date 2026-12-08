import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { FieldContours, type FallbackState } from './Illustrations';

// One fallback template for empty, missing and failed states across the store.
export function PageState({
  title,
  message,
  retry,
  state = 'missing',
  action = { to: '/shop', label: 'Explore the collection' },
  compact = false,
  children,
}: {
  title: string;
  message: string;
  retry?: () => void;
  state?: FallbackState;
  action?: { to: string; label: string } | null;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      className={`mx-auto flex max-w-md flex-col items-center justify-center text-center ${compact ? 'px-4 py-10' : 'min-h-[70dvh] px-6 py-16'}`}
      aria-live="polite"
    >
      <FieldContours state={retry ? 'error' : state} className={compact ? 'w-52' : 'w-72'} />
      <h1
        className={`mt-2 font-display font-medium ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}
      >
        {title}
      </h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6">
        {retry ? (
          <button className="quiet-link" onClick={retry}>
            Try again ↻
          </button>
        ) : (
          action && (
            <Link className="quiet-link" to={action.to}>
              {action.label} ↗
            </Link>
          )
        )}
      </div>
      {children}
    </section>
  );
}

// Loading fills the screen so the footer never jumps into view before the page arrives.
export function LoadingState({ label = 'Preparing the details' }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-[calc(100dvh-4.5rem)] flex-col items-center justify-center gap-3 px-6"
    >
      <FieldContours state="loading" className="w-44 opacity-80" />
      <span className="label-mono">{label}</span>
      <span className="h-0.5 w-24 overflow-hidden bg-line">
        <span className="block h-full w-1/3 animate-loader bg-pine" />
      </span>
    </div>
  );
}
