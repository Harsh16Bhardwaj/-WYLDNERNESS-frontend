export interface PackingItem {
  id: string;
  name: string;
  description: string;
  productSlug: string | null;
  packed: boolean;
  owned: boolean;
  priority: boolean;
}

interface TrekTemplate {
  id: string;
  name: string;
  description: string;
  gear: { name: string; slug: string }[];
  supplies: string[];
}

// These are packing suggestions linked to catalogue slugs, not copied product data.
export const trekTemplates: TrekTemplate[] = [
  {
    id: 'forest',
    name: 'Forest & day trails',
    description: 'A light starting list for a day outside.',
    gear: [
      { name: 'Day pack', slug: 'monolith-32' },
      { name: 'Water flask', slug: 'source-flask' },
      { name: 'Walking poles', slug: 'vector-poles' },
      { name: 'Trail cap', slug: 'wayfarer-cap' },
    ],
    supplies: ['Snacks', 'First-aid kit', 'Offline map'],
  },
  {
    id: 'mountain',
    name: 'Mountain & multi-day',
    description: 'Layers, shelter and overnight essentials.',
    gear: [
      { name: 'Trekking pack', slug: 'monolith-45' },
      { name: 'Two-person tent', slug: 'ridge-2p' },
      { name: 'Sleeping bag', slug: 'stillwater-5' },
      { name: 'Sleeping mat', slug: 'contour-air' },
      { name: 'Walking poles', slug: 'vector-poles' },
    ],
    supplies: ['First-aid kit', 'Food for the trip', 'Route and permits'],
  },
  {
    id: 'winter',
    name: 'Snow & winter',
    description: 'A packing starting point for colder days.',
    gear: [
      { name: 'Warm outer layer', slug: 'moraine-parka' },
      { name: 'Fleece layer', slug: 'cairn-fleece' },
      { name: 'Merino base layer', slug: 'ridge-merino-ls' },
      { name: 'Warm socks', slug: 'trail-merino-socks' },
      { name: 'Water flask', slug: 'source-flask' },
    ],
    supplies: ['Gloves and warm hat', 'First-aid kit', 'Route-specific equipment'],
  },
  {
    id: 'monsoon',
    name: 'Monsoon & wet trails',
    description: 'Rain layers and a dry change for the trail.',
    gear: [
      { name: 'Rain shell', slug: 'strata-shell' },
      { name: 'Trail trousers', slug: 'traverse-trouser' },
      { name: 'Trail boots', slug: 'switchback-mid' },
      { name: 'Spare socks', slug: 'trail-merino-socks' },
    ],
    supplies: ['Dry bags', 'Dry change of clothes', 'First-aid kit'],
  },
  {
    id: 'desert',
    name: 'Desert & dry terrain',
    description: 'Sun cover, water and light layers.',
    gear: [
      { name: 'Sun cap', slug: 'wayfarer-cap' },
      { name: 'Water flask', slug: 'source-flask' },
      { name: 'Light base layer', slug: 'contour-merino-tee' },
      { name: 'Day pack', slug: 'monolith-32' },
    ],
    supplies: ['Sunscreen', 'Extra drinking water', 'Offline map', 'First-aid kit'],
  },
];

export function createChecklist(trekId: string): PackingItem[] {
  const template = trekTemplates.find((trek) => trek.id === trekId);
  if (!template) {
    return [];
  }

  const gear = template.gear.map((item) => ({
    id: `gear:${item.slug}`,
    name: item.name,
    description: 'Default store option available to add to your bag.',
    productSlug: item.slug,
    packed: false,
    owned: false,
    priority: false,
  }));

  const supplies = template.supplies.map((name, index) => ({
    id: `supply:${index}`,
    name,
    description: 'Checklist only.',
    productSlug: null,
    packed: false,
    owned: false,
    priority: false,
  }));

  return [...gear, ...supplies];
}
