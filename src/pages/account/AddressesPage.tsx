import { AddressBook } from '../../components/addresses/AddressBook';

export function AddressesPage() {
  return (
    <section>
      <p className="eyebrow text-muted">SAVED DESTINATIONS</p>
      <h1 className="mb-3 mt-3 font-display text-3xl font-medium">Home, work, the next stop.</h1>
      <p className="mb-8 text-sm text-muted">
        Your delivery addresses stay private to your account.
      </p>
      <AddressBook />
    </section>
  );
}
