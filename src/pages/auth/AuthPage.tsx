import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import {
  clearAuthError,
  beginAuth,
  sessionReceived,
  authFailed,
} from '../../redux/slices/auth-slice';
import { loginSchema, registerSchema } from '../../features/auth/auth.schema';
import { safeReturnPath } from '../../lib/navigation';
import { apiRequest, toApiError } from '../../lib/api-client';
import type { User } from '../../redux/slices/auth-slice';
import { FormField } from '../../components/FormField';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const registerMode = mode === 'register';
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [search] = useSearchParams();
  const returnTo = safeReturnPath(search.get('redirect') ?? search.get('returnTo'));
  const state = location.state as {
    registered?: boolean;
    reset?: boolean;
    email?: string;
  } | null;
  const [values, setValues] = useState({
    firstName: '',
    lastName: '',
    email: state?.email ?? '',
    password: '',
    confirmPassword: '',
  });
  const [fields, setFields] = useState<Record<string, string>>({});
  const errorSummary = useRef<HTMLDivElement>(null);
  const { mutationStatus, error } = useAppSelector((root) => root.auth);
  const pending = mutationStatus === 'loading';

  useEffect(() => {
    dispatch(clearAuthError());
    document.title = `${registerMode ? 'Create account' : 'Sign in'} — WYLDERNESS`;
  }, [dispatch, registerMode]);
  useEffect(() => {
    if (error) {
      errorSummary.current?.focus();
    }
  }, [error]);

  const changeField = (name: string, value: string) => {
    setValues((current) => ({
      ...current,
      [name]: value,
    }));
    setFields((current) => ({
      ...current,
      [name]: '',
    }));
    if (error) {
      dispatch(clearAuthError());
    }
  };
  const fieldError = (name: string) => fields[name] || error?.fields?.[name];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) {
      return;
    }

    const parsed = (registerMode ? registerSchema : loginSchema).safeParse(values);

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errors[String(issue.path[0])] ??= issue.message;
      }

      setFields(errors);
      const firstField = Object.keys(errors)[0];

      if (firstField) {
        document.getElementById(firstField)?.focus();
      }

      return;
    }

    setFields({});
    dispatch(beginAuth());

    // Submit credentials directly so passwords never enter Redux actions or state.
    try {
      const payload = registerMode
        ? {
            ...values,
            email: parsed.data.email,
          }
        : parsed.data;
      const user = await apiRequest<User>(registerMode ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      dispatch(sessionReceived(user));
      const onboarding =
        returnTo === '/'
          ? '/onboarding'
          : `/onboarding?redirect=${encodeURIComponent(returnTo)}`;
      const needsOnboarding = user.onboardingStatus === 'pending';
      navigate(needsOnboarding ? onboarding : returnTo, { replace: true });
    } catch (error) {
      dispatch(authFailed(toApiError(error)));
    }
  };

  const otherPath = `${registerMode ? '/login' : '/register'}?redirect=${encodeURIComponent(returnTo)}`;
  const idleLabel = registerMode ? 'Create account' : 'Sign in';
  const pendingLabel = registerMode ? 'Creating your account…' : 'Signing in…';

  return (
    <>
      <h1 className="font-sans text-3xl font-semibold leading-tight tracking-tight">
        {registerMode ? 'Every adventure begins somewhere.' : 'Welcome back, explorer.'}
      </h1>
      <p className="mb-8 mt-4 text-sm leading-relaxed text-muted">
        {registerMode ? 'Find your wild with WYLDERNESS.' : 'Your next adventure awaits.'}
      </p>
      {!registerMode && state?.reset && (
        <div role="status" className="mb-6 border border-line bg-accent-light p-4 text-sm">
          Your password is reset. Sign in with your new password.
        </div>
      )}
      {error && (
        <div
          ref={errorSummary}
          role="alert"
          tabIndex={-1}
          className="mb-6 border border-rust bg-surface p-4 text-sm text-rust"
        >
          {error.message}
        </div>
      )}
      <form
        onSubmit={submit}
        noValidate
        className="space-y-4"
        aria-label={registerMode ? 'Create account' : 'Sign in'}
      >
        {registerMode && (
          <div className="grid gap-4 sm:grid-cols-2">
            {(['firstName', 'lastName'] as const).map((name) => (
              <FormField
                key={name}
                name={name}
                label={name === 'firstName' ? 'First name' : 'Last name'}
                autoComplete={name === 'firstName' ? 'given-name' : 'family-name'}
                required
                maxLength={80}
                value={values[name]}
                onChange={(event) => changeField(name, event.target.value)}
                error={fieldError(name)}
                disabled={pending}
              />
            ))}
          </div>
        )}
        <FormField
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          maxLength={254}
          value={values.email}
          onChange={(event) => changeField('email', event.target.value)}
          error={fieldError('email')}
          disabled={pending}
        />
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete={registerMode ? 'new-password' : 'current-password'}
          placeholder={registerMode ? 'Create a password' : 'Enter your password'}
          required
          value={values.password}
          onChange={(event) => changeField('password', event.target.value)}
          error={fieldError('password')}
          disabled={pending}
        />
        {!registerMode && (
          <Link
            className="block text-right text-sm text-accent underline"
            to="/forgot-password"
          >
            Forgot password?
          </Link>
        )}
        {registerMode && (
          <p className="text-xs text-muted" aria-live="polite">
            8+ characters ? At most 72 UTF-8 bytes
          </p>
        )}
        {registerMode && (
          <FormField
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Enter your password again"
            required
            value={values.confirmPassword}
            onChange={(event) => changeField('confirmPassword', event.target.value)}
            error={fieldError('confirmPassword')}
            disabled={pending}
          />
        )}
        <button type="submit" className="button-primary w-full" disabled={pending}>
          {pending ? pendingLabel : idleLabel}
        </button>
        <p className="flex items-center justify-center gap-2 text-xs text-muted">
          <FiLock aria-hidden="true" />
          Your details stay with your account.
        </p>
      </form>
      <p className="mt-8 border-t border-line pt-6 text-center text-sm text-muted">
        {registerMode ? 'Already part of the journey?' : 'New to WYLDERNESS?'}{' '}
        <Link to={otherPath} className="font-medium text-accent underline underline-offset-4">
          {registerMode ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </>
  );
}
