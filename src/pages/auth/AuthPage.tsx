import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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
    document.title = `${registerMode ? 'Create account' : 'Sign in'} | WYLDERNESS`;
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

  const idleLabel = registerMode ? 'Create account' : 'Sign in';
  const pendingLabel = registerMode ? 'Creating your account…' : 'Signing in…';

  return (
    <>
      <nav aria-label="Account access" className="relative mb-8 grid grid-cols-2 rounded-lg bg-accent-light p-1 text-sm font-semibold">
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-white shadow-sm transition-transform duration-300 ${registerMode ? 'translate-x-full' : ''}`}
        />
        <Link
          to={`/login?redirect=${encodeURIComponent(returnTo)}`}
          aria-current={!registerMode ? 'page' : undefined}
          className={`relative rounded-md py-2.5 text-center ${registerMode ? 'text-muted' : 'text-ink'}`}
        >
          Sign in
        </Link>
        <Link
          to={`/register?redirect=${encodeURIComponent(returnTo)}`}
          aria-current={registerMode ? 'page' : undefined}
          className={`relative rounded-md py-2.5 text-center ${registerMode ? 'text-ink' : 'text-muted'}`}
        >
          Create account
        </Link>
      </nav>
      <h1 className="mb-6 font-display text-3xl font-medium tracking-tight">
        {registerMode ? 'Join the trail.' : 'Welcome back.'}
      </h1>
      {!registerMode && state?.reset && (
        <div role="status" className="mb-6 rounded-lg border border-line bg-accent-light p-4 text-sm">
          Your password is reset. Sign in with your new password.
        </div>
      )}
      {error && (
        <div
          ref={errorSummary}
          role="alert"
          tabIndex={-1}
          className="mb-6 rounded-lg border border-rust bg-surface p-4 text-sm text-rust"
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
          placeholder={registerMode ? 'At least 8 characters' : 'Enter your password'}
          required
          value={values.password}
          onChange={(event) => changeField('password', event.target.value)}
          error={fieldError('password')}
          disabled={pending}
        />
        {!registerMode && (
          <Link
            className="block text-right text-sm text-muted underline underline-offset-4 hover:text-ink"
            to="/forgot-password"
          >
            Forgot password?
          </Link>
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
      </form>
    </>
  );
}
