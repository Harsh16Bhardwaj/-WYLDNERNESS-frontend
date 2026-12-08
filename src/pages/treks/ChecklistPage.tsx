import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { FiCheck, FiFlag, FiTrash2 } from 'react-icons/fi';
import { FormField } from '../../components/FormField';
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
  const [saved] = useState(loadChecklists);
  const [lists, setLists] = useState(saved.lists);
  const [storageWarning, setStorageWarning] = useState(saved.warning);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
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
        const product = await apiRequest<ProductDetail>(
          `/products/${encodeURIComponent(slug)}`,
        );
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

  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
      <p className="eyebrow text-pine">A LITTLE PREPARATION</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
        Pack for your kind of outside.
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
        Choose a starting list, make it yours and keep track of what is packed. Your lists stay
        in this browser. Adapt these suggestions to your route, weather and guide's advice.
      </p>

      {storageWarning && (
        <p role="alert" className="mt-5 text-sm text-clay">
          {storageWarning}
        </p>
      )}

      <div className="my-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {trekTemplates.map((trek) => (
          <button
            key={trek.id}
            onClick={() => openTrek(trek.id)}
            disabled={isAdding}
            aria-pressed={selectedId === trek.id}
            className={`border p-5 text-left ${selectedId === trek.id ? 'border-pine bg-paper' : 'border-line hover:bg-paper/40'}`}
          >
            <span className="block font-display text-base font-semibold">{trek.name}</span>
            <span className="mt-2 block text-xs leading-relaxed text-muted">
              {trek.description}
            </span>
            {lists[trek.id] && (
              <span className="mt-3 block text-xs text-pine">Saved list</span>
            )}
          </button>
        ))}
      </div>

      {!selectedTrek ? (
        <p className="border border-dashed border-line p-8 text-sm text-muted">
          Choose a trek above to open your checklist.
        </p>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">{selectedTrek.name}</h2>
            <p className="text-sm text-muted" aria-live="polite">
              {packedCount} of {items.length} packed
            </p>
          </div>

          <fieldset disabled={isAdding} className="min-w-0">
            <legend className="sr-only">Packing items</legend>
            {!items.length && (
              <p className="my-6 text-sm text-muted">Your list is empty. Add an item below.</p>
            )}
            <ul className="space-y-3">
              {sortedItems.map((item) => (
                <li
                  key={item.id}
                  className={`border p-5 ${item.priority ? 'border-lichen bg-lichen/10' : 'border-line'}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={item.packed}
                      onChange={() => toggleItem(item.id, 'packed')}
                      aria-label={`Packed: ${item.name}`}
                      className="mt-1 h-5 w-5 accent-pine"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`break-words font-semibold ${item.packed ? 'text-muted line-through' : ''}`}
                      >
                        {item.name}
                      </p>
                      <p className="mt-1 break-words text-sm text-muted">{item.description}</p>
                      {item.productSlug && (
                        <Link
                          className="mt-2 inline-block text-xs underline"
                          to={`/product/${item.productSlug}`}
                        >
                          View gear
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id, 'priority')}
                      aria-pressed={item.priority}
                      className="flex min-h-10 items-center gap-2"
                    >
                      <FiFlag />
                      {item.priority ? 'Prioritized' : 'Prioritize'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id, 'owned')}
                      aria-pressed={item.owned}
                      className="flex min-h-10 items-center gap-2"
                    >
                      <FiCheck />
                      {item.owned ? 'Already owned' : 'I already own it'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="flex min-h-10 items-center gap-2 text-clay"
                    >
                      <FiTrash2 />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <form
              onSubmit={addCustomItem}
              className="my-8 space-y-4 border-t border-line pt-6"
              noValidate
            >
              <h3 className="font-semibold">Add your own item</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  name="packing-name"
                  label="Item name"
                  value={name}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                />
                <FormField
                  name="packing-description"
                  label="Short description (optional)"
                  value={description}
                  maxLength={240}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              {formError && (
                <p role="alert" className="text-sm text-clay">
                  {formError}
                </p>
              )}
              <button className="text-link">Add item to checklist</button>
              <p className="text-xs text-muted">
                Personal items stay on this checklist and never go into your shopping bag.
              </p>
            </form>
          </fieldset>

          <div className="border border-line bg-paper/40 p-6">
            <h3 className="font-semibold">Ready to gather your gear?</h3>
            <p className="my-3 text-sm leading-relaxed text-muted">
              Add one default option for each needed store item. Packed and owned items are
              excluded. You can visit product pages afterward to choose different sizes or
              colours and adjust your bag.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                className="button-primary"
                disabled={isAdding || !neededGear.length}
                onClick={() => void addNeededGear()}
              >
                {isAdding ? 'Adding gear...' : 'Add needed gear to bag'}
              </button>
              <Link to="/cart" className="text-link">
                Review bag
              </Link>
            </div>
            {message && (
              <p role="status" className="mt-4 text-sm text-pine">
                {message}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm text-clay">
                {error}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
