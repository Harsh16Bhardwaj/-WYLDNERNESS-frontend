import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { logout } from '../features/auth/auth-slice';
import { explorerOptions, selectedLabels } from '../features/preferences/options';

export function ProfilePage() {
  const { user, error, mutationStatus } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    document.title = 'Your account ? WYLDERNESS';
  }, []);
  if (!user) {
    return null;
  }

  const signOut = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate('/', { replace: true });
    } catch {
      /* Keep the account visible until logout is confirmed. */
    }
  };

  return (
    <section>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your profile.</h1>
          <p className="mt-3 text-base text-muted">A little place for your next adventure.</p>
        </div>
        <button
          onClick={() => {
            void signOut();
          }}
          className="text-link"
          disabled={mutationStatus === 'loading'}
        >
          {mutationStatus === 'loading' ? 'Signing out?' : 'Sign out'}
        </button>
      </div>
      {error && (
        <div role="alert" className="mb-6 border border-rust p-4 text-sm text-rust">
          {error.message}
        </div>
      )}
      <div className="mb-8 flex items-center gap-5 border-b border-line pb-8">
        <span
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink text-2xl font-medium text-white"
          aria-hidden="true"
        >
          {user.firstName.charAt(0)}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{user.name}</h2>
          <p className="mt-1 break-words text-sm text-muted">{user.email}</p>
          <p className="mt-2 text-xs text-muted">
            Member since{' '}
            {new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(
              new Date(user.createdAt),
            )}
          </p>
        </div>
      </div>
      <h2 className="mb-5 text-lg font-semibold">Account details</h2>
      <dl className="grid gap-5 sm:grid-cols-2">
        {[
          ['First name', user.firstName],
          ['Last name', user.lastName],
          ['Email address', user.email],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="mb-2 text-sm font-medium">{label}</dt>
            <dd className="min-h-12 break-words border border-line bg-surface px-4 py-3 text-base">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <section className="mt-10 border-t border-line pt-7">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Your kind of outside</h2>
            <p className="mt-2 text-sm text-muted">
              The interests you have shared with WYLDERNESS.
            </p>
          </div>
          <Link to="/account/preferences" className="text-link">
            Edit preferences
          </Link>
        </div>
        {user.preferences ? (
          <dl className="grid gap-6 sm:grid-cols-2">
            {(
              ['activities', 'conditions', 'seasons', 'tripDuration', 'collectionGroups'] as const
            ).map((key) => (
              <div key={key}>
                <dt className="mb-2 text-sm font-medium">
                  {key === 'tripDuration'
                    ? 'Trip duration'
                    : key === 'collectionGroups'
                      ? 'Collections'
                      : key.charAt(0).toUpperCase() + key.slice(1)}
                </dt>
                <dd className="text-sm leading-relaxed text-muted">
                  {selectedLabels(explorerOptions[key], user.preferences![key]).join(', ') ||
                    'No specific preference'}
                </dd>
              </div>
            ))}
            <div>
              <dt className="mb-2 text-sm font-medium">Experience</dt>
              <dd className="text-sm text-muted">
                {explorerOptions.experienceLevel.find(
                  (option) => option.value === user.preferences?.experienceLevel,
                )?.label ?? 'No specific preference'}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm leading-relaxed text-muted">
            You haven?t chosen any interests yet. Add them whenever you feel like exploring a little
            further.
          </p>
        )}
      </section>
    </section>
  );
}
