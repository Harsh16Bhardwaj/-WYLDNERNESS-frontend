import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchSession } from '../../redux/slices/auth-slice';
import { LoadingState, PageState } from '../../components/PageState';
import { safeReturnPath } from '../../lib/navigation';

export function AuthGuard({ guest = false }: { guest?: boolean }) {
  const auth = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const location = useLocation();

  if (auth.sessionStatus === 'unknown' || auth.sessionRequestId) {
    return <LoadingState label="Checking your account…" />;
  }

  if (auth.sessionStatus === 'error') {
    return (
      <PageState
        title="We couldn’t check your session"
        message={auth.error?.message ?? 'Please try again.'}
        retry={() => {
          void dispatch(fetchSession());
        }}
      />
    );
  }

  if (guest && auth.user) {
    const search = new URLSearchParams(location.search);
    const returnTo = safeReturnPath(search.get('redirect') ?? search.get('returnTo'));
    // A new account can reach this guard before the form's own navigation finishes,
    // so the guard also sends unfinished profiles to onboarding.
    const onboarding =
      returnTo === '/' ? '/onboarding' : `/onboarding?redirect=${encodeURIComponent(returnTo)}`;

    return (
      <Navigate to={auth.user.onboardingStatus === 'pending' ? onboarding : returnTo} replace />
    );
  }

  if (!guest && !auth.user) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname + location.search + location.hash)}`}
        replace
      />
    );
  }

  return <Outlet />;
}

export function ProtectedRoute() {
  return <AuthGuard />;
}

export function GuestRoute() {
  return <AuthGuard guest />;
}
