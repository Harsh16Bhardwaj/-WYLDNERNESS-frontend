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
      <div className="relative">
        <input
          {...props}
          id={name}
          name={name}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId}
          className={`form-input ${isPassword ? 'pr-12' : ''} ${error ? 'border-rust' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            className="absolute right-4 top-3 text-muted"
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
