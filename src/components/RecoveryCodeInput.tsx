import { useRef } from 'react';

export function RecoveryCodeInput({
  value,
  onChange,
  disabled,
}: {
  value: string[];
  onChange: (digits: string[]) => void;
  disabled: boolean;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">Six-digit recovery code</legend>
      <div className="flex gap-2">
        {value.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputs.current[index] = node;
            }}
            aria-label={`Code digit ${index + 1}`}
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            value={digit}
            disabled={disabled}
            maxLength={1}
            className="form-input min-w-0 px-0 text-center text-xl"
            onChange={(event) => {
              const next = [...value];
              next[index] = event.target.value.replace(/\D/g, '').slice(-1);
              onChange(next);
              if (next[index]) {
                inputs.current[index + 1]?.focus();
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || (event.key === 'Backspace' && !digit)) {
                inputs.current[index - 1]?.focus();
              }

              if (event.key === 'ArrowRight') {
                inputs.current[index + 1]?.focus();
              }
            }}
            onPaste={(event) => {
              event.preventDefault();
              const code = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);

              if (code) {
                onChange(Array.from({ length: 6 }, (item, index) => code[index] ?? ''));
                inputs.current[Math.min(code.length, 5)]?.focus();
              }
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}
