import { useState, type InputHTMLAttributes } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  name: string;
}

export function FormField({ label, error, hint, name, type = 'text', ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && visible ? 'text' : type;
  // Hidden passwords draw trail stars over the real (transparent) password input.
  const masked = isPassword && !visible;
  // The star mask stops at ten characters so it never overlaps the eye button.
  const maskLength = Math.min(String(props.value ?? '').length, 10);
  let descriptionId: string | undefined;

  if (error) {
    descriptionId = `${name}-error`;
  } else if (hint) {
    descriptionId = `${name}-hint`;
  }

  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="group relative">
        <input
          {...props}
          id={name}
          name={name}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId}
          className={`form-input ${isPassword ? 'pr-12' : ''} ${masked ? 'text-transparent caret-transparent' : ''} ${error ? 'border-rust' : ''}`}
        />
        {masked && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-4 right-12 flex items-center overflow-hidden whitespace-nowrap text-sm tracking-[0.25em] text-pine"
          >
            {'✦'.repeat(maskLength)}
            <span className="ml-0.5 hidden h-5 w-px animate-pulse bg-ink group-focus-within:inline-block" />
          </span>
        )}
        {isPassword && (
          <button
            type="button"
            className="absolute right-4 top-3.5 text-muted hover:text-ink"
            aria-label={
              visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`
            }
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <FiEyeOff size={19} /> : <FiEye size={19} />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${name}-error`} className="mt-2 text-xs text-rust">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${name}-hint`} className="mt-2 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
