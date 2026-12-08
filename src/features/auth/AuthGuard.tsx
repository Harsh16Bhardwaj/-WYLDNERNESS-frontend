import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchSession } from '../../redux/slices/auth-slice';
import { PageState } from '../../components/PageState';
import { safeReturnPath } from '../../lib/navigation';

export function AuthGuard({ guest = false }: { guest?: boolean }) {
  const auth = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const location = useLocation();

  if (auth.sessionStatus === 'unknown' || auth.sessionRequestId) {
    return <PageState title="Finding your way…" message="Checking your account session." />;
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
    return (
      <Navigate
        to={safeReturnPath(
          new URLSearchParams(location.search).get('redirect') ??
            new URLSearchParams(location.search).get('returnTo'),
        )}
        replace
      />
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
