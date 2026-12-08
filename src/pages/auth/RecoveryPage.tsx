import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, toApiError, type ApiError } from '../../lib/api-client';
import { emailSchema, resetPasswordSchema } from '../../features/auth/auth.schema';
import { FormField } from '../../components/FormField';
import { RecoveryCodeInput } from '../../components/RecoveryCodeInput';

export function RecoveryPage({ reset = false }: { reset?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const context = location.state as {
    email?: string;
    cooldown?: number;
  } | null;
  const [email, setEmail] = useState(context?.email ?? '');
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(context?.cooldown ?? 0);
  useEffect(() => {
    document.title = `${reset ? 'A fresh start' : 'Password recovery'} — WYLDERNESS`;
  }, [reset]);
  useEffect(() => {
    if (!cooldown) {
      return;
    }

    const timer = setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const requestCode = async () => {
    const parsed = emailSchema.safeParse(email);

    if (!parsed.success) {
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Enter a valid email address.',
        fields: { email: 'Enter a valid email address.' },
      });

      return;
    }

    if (pending) {
      return;
    }

    setPending(true);
    setError(null);
    setMessage('');
    try {
      const result = await apiRequest<{
        message: string;
        retryAfterSeconds: number;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: parsed.data }),
      });

      if (reset) {
        setCooldown(result.retryAfterSeconds);
        setMessage(result.message);
        setCode(Array(6).fill(''));
      } else {
        navigate('/reset-password', {
          state: {
            email: parsed.data,
            cooldown: result.retryAfterSeconds,
          },
        });
      }
    } catch (failure) {
      setError(toApiError(failure));
    } finally {
      setPending(false);
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) {
      return;
    }

    if (!reset) {
      await requestCode();

      return;
    }

    const parsed = resetPasswordSchema.safeParse({
      email,
      code: code.join(''),
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fields[String(issue.path[0])] ??= issue.message;
      }

      setError({
        code: 'VALIDATION_ERROR',
        message: 'Please correct the highlighted fields.',
        fields,
      });

      return;
    }

    setPending(true);
    setError(null);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      navigate('/login', {
        replace: true,
        state: { reset: true },
      });
    } catch (failure) {
      setError(toApiError(failure));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <h1 className="font-sans text-3xl font-semibold tracking-tight">
        {reset ? 'A fresh start.' : 'Lost your way?'}
      </h1>
      <p className="mb-7 mt-4 text-sm text-muted">
        {reset
          ? 'Enter the code from your email and choose a new password. Codes expire in 10 minutes.'
          : 'We’ll help you find your way back.'}
      </p>
      {error && (
        <div role="alert" className="mb-5 border border-clay p-4 text-sm text-rust">
          {error.message}
        </div>
      )}
      {message && (
        <p role="status" className="mb-5 text-sm text-accent">
          {message}
        </p>
      )}
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormField
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error?.fields?.email}
          disabled={pending}
          required
        />
        {reset && (
          <>
            <RecoveryCodeInput value={code} onChange={setCode} disabled={pending} />
            {error?.fields?.code && <p className="text-xs text-rust">{error.fields.code}</p>}
            <FormField
              name="password"
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={error?.fields?.password}
              hint="At least 8 characters; no more than 72 UTF-8 bytes."
              disabled={pending}
            />
            <FormField
              name="confirmPassword"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              error={error?.fields?.confirmPassword}
              disabled={pending}
            />
          </>
        )}
        <button className="button-primary w-full" disabled={pending}>
          {pending ? 'Please wait…' : reset ? 'Reset password' : 'Send recovery code'}
        </button>
      </form>
      {reset && (
        <div className="mt-6 flex justify-between gap-4 text-sm">
          <button
            disabled={pending || cooldown > 0}
            onClick={() => {
              void requestCode();
            }}
            className="text-accent underline disabled:text-muted"
          >
            {cooldown ? `Resend in ${cooldown}s` : 'Resend code'}
          </button>
          <Link to="/forgot-password" className="underline">
            Change email
          </Link>
        </div>
      )}
      <Link
        to="/login"
        className="mt-7 block border-t border-line pt-5 text-center text-sm underline"
      >
        Back to login
      </Link>
    </>
  );
}
