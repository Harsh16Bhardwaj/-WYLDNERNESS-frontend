import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { FiCheck, FiFlag, FiPlus, FiTrash2 } from 'react-icons/fi';
import { TrekPhoto } from '../../components/Illustrations';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { addItem } from '../../redux/slices/cart-slice';
import { apiRequest, toApiError } from '../../lib/api-client';
import {
  createChecklist,
  trekTemplates,
  type PackingItem,
} from '../../features/checklist/templates';
import { loadChecklists, saveChecklists } from '../../features/checklist/storage';
import type { ProductDetail } from '../../features/products/types';
import type { CartItem } from '../../features/cart/types';
import { createCartItem } from '../../features/cart/cart-item';

const customItemSchema = z.object({
  name: z.string().trim().min(1, 'Enter an item name.').max(100),
  description: z.string().trim().max(240),
});

export function ChecklistPage() {
  const [params] = useSearchParams();
  const [saved] = useState(loadChecklists);
  // A trek linked from the home page (?trek=monsoon) opens straight away.
  const [linkedTrek] = useState(() => {
    const id = params.get('trek');
    return trekTemplates.some((trek) => trek.id === id) ? id : null;
  });
  const [lists, setLists] = useState(() =>
    linkedTrek && !saved.lists[linkedTrek]
      ? { ...saved.lists, [linkedTrek]: createChecklist(linkedTrek) }
      : saved.lists,
  );
  const [storageWarning, setStorageWarning] = useState(saved.warning);
  const [selectedId, setSelectedId] = useState<string | null>(linkedTrek);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector((state) => state.cart.items);

  const selectedTrek = trekTemplates.find((trek) => trek.id === selectedId);
  const items = selectedId ? (lists[selectedId] ?? []) : [];
  const sortedItems = [...items].sort((a, b) => Number(b.priority) - Number(a.priority));
  const packedCount = items.filter((item) => item.packed).length;
  const neededGear = items.filter((item) => item.productSlug && !item.packed && !item.owned);

  useEffect(() => {
    document.title = 'Trek packing checklist — WYLDERNESS';
  }, []);

  useEffect(() => {
    if (!saveChecklists(lists)) {
      setStorageWarning(
        'Browser storage is unavailable. Changes will last only while this page is open.',
      );
    }
  }, [lists]);

  useEffect(() => {
    if (selectedId) {
      listRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedId]);

  function openTrek(trekId: string) {
    setSelectedId(trekId);
    setName('');
    setDescription('');
    setMessage('');
    setError('');
    setFormError('');

    // Seed once. An intentionally emptied list stays empty on the next visit.
    setLists((current) => {
      if (current[trekId]) {
        return current;
      }
      return { ...current, [trekId]: createChecklist(trekId) };
    });
  }

  function toggleItem(id: string, field: 'packed' | 'owned' | 'priority') {
    if (!selectedId) {
      return;
    }

    setLists((current) => {
      const currentItems = current[selectedId] ?? [];
      const updatedItems = currentItems.map((item) => {
        if (item.id !== id) {
          return item;
        }

        return { ...item, [field]: !item[field] };
      });

      return { ...current, [selectedId]: updatedItems };
    });
    setMessage('');
  }

  function removeItem(id: string) {
    if (!selectedId) {
      return;
    }

    setLists((current) => {
      const currentItems = current[selectedId] ?? [];
      const remainingItems = currentItems.filter((item) => item.id !== id);

      return { ...current, [selectedId]: remainingItems };
    });
    setMessage('');
  }

  function addCustomItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = customItemSchema.safeParse({ name, description });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]!.message);
      return;
    }
    if (!selectedId || items.length >= 100) {
      setFormError('Keep this checklist to 100 items or fewer.');
      return;
    }

    const item: PackingItem = {
      id: `custom:${crypto.randomUUID()}`,
      ...parsed.data,
      productSlug: null,
      packed: false,
      owned: false,
      priority: false,
    };

    setLists((current) => ({ ...current, [selectedId]: [...current[selectedId]!, item] }));
    setName('');
    setDescription('');
    setFormError('');
  }

  async function addNeededGear() {
    if (isAdding || !neededGear.length) {
      return;
    }

    setIsAdding(true);
    setMessage('');
    setError('');

    try {
      const additions: CartItem[] = [];
      const skipped: string[] = [];
      let alreadyInBag = 0;
      const slugs = new Set<string>();
      for (const item of neededGear) {
        if (item.productSlug) {
          slugs.add(item.productSlug);
        }
      }

      // Resolve live prices and default variants through the existing product API.
      // Collect everything before changing the bag so a failed fetch adds nothing.
      for (const slug of slugs) {
        const product = await apiRequest<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
        const variant = product.variants.find((item) => item.id === product.defaultVariantId);

        if (!variant || variant.availableStock < 1 || variant.maxOrderQuantity < 1) {
          skipped.push(product.name);
          continue;
        }
        if (cartItems.some((item) => item.variantId === variant.id)) {
          alreadyInBag += 1;
          continue;
        }

        additions.push(createCartItem(product, variant));
      }

      for (const item of additions) {
        dispatch(addItem(item));
      }

      let result = `${additions.length} gear items added to your bag.`;
      if (alreadyInBag) {
        result += ` ${alreadyInBag} already in your bag.`;
      }
      if (skipped.length) {
        result += ` Default option unavailable: ${skipped.join(', ')}.`;
      }
      setMessage(result);
    } catch (error) {
      setError(toApiError(error).message);
    } finally {
      setIsAdding(false);
    }
  }

  const progress = items.length ? Math.round((packedCount / items.length) * 100) : 0;

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <header className="border-b border-line pb-6">
        <p className="label-mono">Packing lists</p>
        <h1 className="mt-2 font-display text-3xl font-medium sm:text-4xl">
          Pack for your kind of outside.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Pick a trek below to open a ready-made list. Tick items off as you pack, then send the
          gear you still need straight to your bag. Lists are saved in this browser.
        </p>
      </header>

      {storageWarning && (
        <p role="alert" className="mt-5 text-sm text-clay">
          {storageWarning}
        </p>
      )}

      <p className="label-mono mt-8">Step 1 · Choose your trek</p>
      <div className="mb-10 mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {trekTemplates.map((trek) => {
          const saved = lists[trek.id] ?? [];
          const done = saved.filter((item) => item.packed).length;
          const active = selectedId === trek.id;

          return (
            <button
              key={trek.id}
              onClick={() => openTrek(trek.id)}
              disabled={isAdding}
              aria-pressed={active}
              className={`group overflow-hidden rounded-lg border bg-white p-2 text-left transition ${active ? 'border-pine ring-1 ring-pine' : 'border-line hover:border-pine/50'}`}
            >
              <span className="block overflow-hidden rounded-md bg-paper">
                <TrekPhoto
                  id={trek.id}
                  className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="mt-2 block text-sm font-medium">{trek.name}</span>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
                <span
                  className="block h-full bg-pine transition-all"
                  style={{ width: `${saved.length ? (done / saved.length) * 100 : 0}%` }}
                />
              </span>
              <span className="mt-1 block text-[11px] text-muted">
                {saved.length ? `${done}/${saved.length} packed` : trek.description}
              </span>
            </button>
          );
        })}
      </div>

      {!selectedTrek ? (
        <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
          Choose a trek above to open its list.
        </p>
      ) : (
        <div ref={listRef} className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-6">
            <div>
              <p className="label-mono">Step 2 · Pack it</p>
              <h2 className="mt-1 font-display text-2xl font-medium">{selectedTrek.name}</h2>
            </div>
            <p className="text-xs text-muted">
              Tap an item when it’s packed · <FiFlag className="inline" aria-hidden="true" /> must
              bring · <FiCheck className="inline" aria-hidden="true" /> already own (won’t be added
              to your bag)
            </p>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <fieldset disabled={isAdding} className="min-w-0">
              <legend className="sr-only">Packing items</legend>
              {!items.length && (
                <p className="mb-4 text-sm text-muted">Your list is empty. Add an item below.</p>
              )}
              <ul className="grid gap-3 sm:grid-cols-2">
                {sortedItems.map((item) => (
                  <li
                    key={item.id}
                    className={`group flex items-start gap-3 rounded-lg border p-3 transition-colors ${item.packed ? 'border-pine/40 bg-accent-light' : item.priority ? 'border-pine/50 bg-accent-light' : 'border-line bg-white hover:border-pine/50'}`}
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.packed}
                        onChange={() => toggleItem(item.id, 'packed')}
                        aria-label={`Packed: ${item.name}`}
                        className="peer sr-only"
                      />
                      <span
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-pine ${item.packed ? 'scale-110 border-pine bg-pine text-white' : 'border-control'}`}
                      >
                        {item.packed && <FiCheck size={14} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block break-words text-sm font-medium ${item.packed ? 'text-muted line-through' : ''}`}
                        >
                          {item.name}
                        </span>
                        {item.id.startsWith('custom:') && item.description && (
                          <span className="mt-0.5 block break-words text-xs text-muted">
                            {item.description}
                          </span>
                        )}
                        {item.productSlug && (
                          <Link
                            className="mt-1 inline-block text-xs text-pine underline"
                            to={`/product/${item.productSlug}`}
                          >
                            View gear
                          </Link>
                        )}
                      </span>
                    </label>
                    <div className="flex shrink-0 items-center gap-1 text-muted">
                      {[
                        {
                          field: 'priority' as const,
                          label: item.priority ? 'Prioritized' : 'Prioritize',
                          text: 'Must bring',
                          Icon: FiFlag,
                          on: item.priority,
                        },
                        {
                          field: 'owned' as const,
                          label: item.owned ? 'Already owned' : 'I already own it',
                          text: 'Own it',
                          Icon: FiCheck,
                          on: item.owned,
                        },
                      ].map(({ field, label, text, Icon, on }) => (
                        <button
                          key={field}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={on}
                          onClick={() => toggleItem(item.id, field)}
                          className={`flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition active:scale-95 ${on ? 'border-pine bg-pine text-white' : 'border-line bg-white hover:border-ink hover:text-ink'}`}
                        >
                          <Icon size={12} aria-hidden="true" />
                          {text}
                        </button>
                      ))}
                      <button
                        type="button"
                        title="Remove"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="grid h-8 w-8 place-items-center rounded-md transition hover:bg-white hover:text-rust active:scale-90"
                      >
                        <FiTrash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <form
                onSubmit={addCustomItem}
                className="mt-3 flex flex-wrap gap-2 rounded-lg border border-dashed border-control p-2"
                noValidate
              >
                <label className="sr-only" htmlFor="packing-name">
                  Item name
                </label>
                <input
                  id="packing-name"
                  value={name}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Add an item…"
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none"
                />
                <label className="sr-only" htmlFor="packing-description">
                  Short description (optional)
                </label>
                <input
                  id="packing-description"
                  value={description}
                  maxLength={240}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Note (optional)"
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-muted outline-none"
                />
                <button
                  aria-label="Add item to checklist"
                  className="grid h-9 w-9 place-items-center rounded-md bg-pine text-white transition hover:bg-accent-hover active:scale-90"
                >
                  <FiPlus aria-hidden="true" />
                </button>
              </form>
              {formError && (
                <p role="alert" className="mt-2 text-sm text-clay">
                  {formError}
                </p>
              )}
            </fieldset>

            <aside className="card p-5 lg:sticky lg:top-24">
              <p className="label-mono">{selectedTrek.name}</p>
              <p className="mt-3 font-display text-4xl font-medium" aria-live="polite">
                {packedCount}
                <span className="text-lg text-muted"> / {items.length} packed</span>
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-pine transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted">
                {progress === 100 && items.length
                  ? 'All packed. Enjoy the trail.'
                  : 'Tap an item when it is in the pack.'}
              </p>
              <div className="mt-6 border-t border-line pt-5">
                <p className="text-sm">
                  <strong>{neededGear.length}</strong> store items still needed
                </p>
                <button
                  className="button-primary mt-3 w-full"
                  disabled={isAdding || !neededGear.length}
                  onClick={() => void addNeededGear()}
                >
                  {isAdding ? 'Adding gear...' : 'Add gear to bag'}
                </button>
                <Link to="/cart" className="mt-3 block text-center text-xs text-muted underline">
                  Review bag
                </Link>
                {message && (
                  <p role="status" className="mt-3 text-sm text-pine">
                    {message}
                  </p>
                )}
                {error && (
                  <p role="alert" className="mt-3 text-sm text-clay">
                    {error}
                  </p>
                )}
                <p className="mt-4 text-[11px] leading-relaxed text-muted">
                  Adds one default option per item. Packed and owned items are skipped; your own
                  items stay on the list only.
                </p>
              </div>
            </aside>
          </div>
        </div>
      )}
    </section>
  );
}
