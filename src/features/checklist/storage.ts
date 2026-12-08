import { z } from 'zod';
import type { PackingItem } from './templates';

const storageKey = 'wylderness-packing-checklists-v1';

const itemSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(240),
  productSlug: z.string().min(1).max(100).nullable(),
  packed: z.boolean(),
  owned: z.boolean(),
  priority: z.boolean(),
});

const savedSchema = z.record(z.string(), z.array(itemSchema).max(100));

export type SavedChecklists = Record<string, PackingItem[]>;

export function loadChecklists(): { lists: SavedChecklists; warning: string } {
  try {
    const saved = localStorage.getItem(storageKey);
    return { lists: saved ? savedSchema.parse(JSON.parse(saved)) : {}, warning: '' };
  } catch {
    return {
      lists: {},
      warning: 'Saved checklists could not be loaded. You can start a fresh list here.',
    };
  }
}

export function saveChecklists(lists: SavedChecklists): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(lists));
    return true;
  } catch {
    return false;
  }
}
