import { useEffect, useState } from 'react';
import { FiPlus, FiHome } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import {
  deleteAddress,
  fetchAddresses,
  updateAddress,
} from '../../redux/slices/addresses-slice';
import type { Address, AddressSnapshot } from '../../features/addresses/types';
import { Modal } from '../Modal';
import { AddressForm } from './AddressForm';

export function AddressText({ address }: { address: AddressSnapshot | Address }) {
  return (
    <address className="text-sm not-italic leading-relaxed text-muted">
      <strong className="text-ink">{address.fullName}</strong>
      <br />
      {address.addressLine1}
      {address.addressLine2 ? `, ${address.addressLine2}` : ''}
      {address.landmark ? `, ${address.landmark}` : ''}
      <br />
      {address.city}, {address.state} | {address.postalCode}
      <br />
      India · {address.phone}
    </address>
  );
}

export function AddressBook({
  selectedId,
  select,
}: {
  selectedId?: string;
  select?: (id: string) => void;
}) {
  const { items, status, error, mutationStatus } = useAppSelector((state) => state.addresses);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Address | undefined>();
  const [prompted, setPrompted] = useState(false);

  useEffect(() => {
    setOpen(false);
    setEditing(undefined);
    setPrompted(false);
  }, [userId]);

  useEffect(() => {
    const request = dispatch(fetchAddresses());
    return () => request.abort();
  }, [dispatch, userId]);

  useEffect(() => {
    if (select && status === 'succeeded' && !items.length && !prompted) {
      setOpen(true);
      setPrompted(true);
    }
  }, [select, status, items.length, prompted]);

  return (
    <div>
      {status === 'loading' && (
        <p role="status" className="py-4 text-sm text-muted">
          Finding your saved addresses…
        </p>
      )}
      {error && !open && (
        <p role="alert" className="mb-5 text-sm text-clay">
          {error.message}
          <button className="ml-3 underline" onClick={() => void dispatch(fetchAddresses())}>
            Retry
          </button>
        </p>
      )}
      {status === 'succeeded' && !items.length && (
        <p className="my-5 text-sm text-muted">
          Your next destination starts here. Save a delivery address to continue.
        </p>
      )}
      <div className="grid gap-4">
        {items.map((address) => (
          <article
            key={address.id}
            className={`rounded-lg border bg-white p-5 ${selectedId === address.id ? 'border-pine ring-1 ring-pine' : 'border-line'}`}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              {select ? (
                <label className="flex items-center gap-3 text-sm font-semibold capitalize">
                  <input
                    type="radio"
                    name="checkout-address"
                    checked={selectedId === address.id}
                    onChange={() => select(address.id)}
                  />
                  Deliver to {address.label}
                </label>
              ) : (
                <p className="flex items-center gap-2 text-sm font-semibold capitalize">
                  <FiHome />
                  {address.label}
                </p>
              )}
              {address.isDefault && (
                <span className="rounded-full bg-lichen/20 px-2.5 py-1 text-xs text-pine">Default</span>
              )}
            </div>
            <AddressText address={address} />
            <div className="mt-4 flex flex-wrap gap-5 text-xs">
              <button
                className="min-h-9 underline"
                disabled={mutationStatus === 'loading'}
                onClick={() => {
                  setEditing(address);
                  setOpen(true);
                }}
              >
                Edit
              </button>
              {!address.isDefault && (
                <button
                  className="min-h-9 underline"
                  disabled={mutationStatus === 'loading'}
                  onClick={() =>
                    void dispatch(
                      updateAddress({
                        id: address.id,
                        input: { isDefault: true },
                      }),
                    )
                  }
                >
                  Make default
                </button>
              )}
              {!select && (
                <button
                  className="min-h-9 text-clay underline"
                  disabled={mutationStatus === 'loading'}
                  onClick={() => void dispatch(deleteAddress(address.id))}
                >
                  Remove
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <button
        className="mt-4 flex min-h-11 items-center gap-2 rounded-lg border border-dashed border-pine px-5 text-sm font-semibold text-pine hover:bg-accent-light"
        disabled={status === 'loading' || mutationStatus === 'loading'}
        onClick={() => {
          setEditing(undefined);
          setOpen(true);
        }}
      >
        <FiPlus />
        Add New Address
      </button>
      <Modal
        open={open && (!editing || editing.userId === userId)}
        close={() => setOpen(false)}
        title={editing ? 'Edit delivery address' : 'A new destination'}
      >
        <AddressForm
          key={`${userId}:${editing?.id ?? 'new'}`}
          initial={editing}
          cancel={() => setOpen(false)}
          saved={(address) => {
            select?.(address.id);
            setOpen(false);
            setEditing(undefined);
          }}
        />
      </Modal>
    </div>
  );
}
