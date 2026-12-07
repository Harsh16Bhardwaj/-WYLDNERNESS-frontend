import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { addAddress, updateAddress } from '../../features/addresses/addresses-slice';
import {
  addressSchema,
  emptyAddress,
  type Address,
  type AddressInput,
} from '../../features/addresses/types';
import { FormField } from '../FormField';

const fields = [
  ['fullName', 'Recipient name'],
  ['phone', 'Mobile number'],
  ['addressLine1', 'Street / building / house'],
  ['addressLine2', 'Apartment / area (optional)'],
  ['landmark', 'Landmark (optional)'],
  ['city', 'City'],
  ['state', 'State'],
  ['postalCode', 'PIN code'],
] as const;

export function AddressForm({
  initial,
  saved,
  cancel,
}: {
  initial?: Address;
  saved: (address: Address) => void;
  cancel: () => void;
}) {
  const [values, setValues] = useState<AddressInput>(() =>
    initial
      ? {
          label: initial.label,
          fullName: initial.fullName,
          phone: initial.phone,
          addressLine1: initial.addressLine1,
          addressLine2: initial.addressLine2,
          landmark: initial.landmark,
          city: initial.city,
          state: initial.state,
          postalCode: initial.postalCode,
          country: 'IN',
          isDefault: initial.isDefault,
        }
      : emptyAddress(),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { mutationStatus, error } = useAppSelector((state) => state.addresses);
  const dispatch = useAppDispatch();
  const pending = mutationStatus === 'loading';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const result = addressSchema.safeParse(values);
    if (!result.success) {
      const messages: Record<string, string> = {};
      for (const issue of result.error.issues) {
        messages[String(issue.path[0])] ??= issue.message;
      }
      setErrors(messages);
      return;
    }

    setErrors({});
    try {
      const address = initial
        ? await dispatch(
            updateAddress({
              id: initial.id,
              input: result.data,
            }),
          ).unwrap()
        : await dispatch(addAddress(result.data)).unwrap();
      saved(address);
    } catch {
      // Keep the entered address; the slice exposes the API error for retry.
    }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-5 pt-6">
      <p className="text-sm text-muted">
        Indian delivery addresses only. PIN codes are format-checked; serviceability is not
        verified.
      </p>
      {error && (
        <p role="alert" className="text-sm text-clay">
          {error.message}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map(([name, label]) => (
          <div key={name} className={name.startsWith('address') ? 'sm:col-span-2' : ''}>
            <FormField
              name={name}
              label={label}
              value={values[name]}
              disabled={pending}
              maxLength={name === 'phone' ? 25 : 160}
              inputMode={name === 'phone' || name === 'postalCode' ? 'numeric' : undefined}
              autoComplete={
                name === 'fullName'
                  ? 'name'
                  : name === 'phone'
                    ? 'tel'
                    : name === 'postalCode'
                      ? 'postal-code'
                      : 'off'
              }
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  [name]: event.target.value,
                }))
              }
              error={errors[name] ?? error?.fields?.[name]}
            />
          </div>
        ))}
      </div>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Save as</legend>
        <div className="flex gap-5">
          {(['home', 'work', 'other'] as const).map((label) => (
            <label key={label} className="flex items-center gap-2 text-sm capitalize">
              <input
                type="radio"
                name="address-label"
                value={label}
                checked={values.label === label}
                disabled={pending}
                onChange={() =>
                  setValues((current) => ({
                    ...current,
                    label,
                  }))
                }
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.isDefault}
          disabled={pending}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              isDefault: event.target.checked,
            }))
          }
        />
        Make this my default address
      </label>
      <div className="flex flex-wrap gap-3">
        <button className="button-primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save address'}
        </button>
        <button
          type="button"
          className="min-h-11 px-4 text-sm underline"
          onClick={cancel}
          disabled={pending}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
