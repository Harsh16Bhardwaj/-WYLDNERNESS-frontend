// Field Contours: fine survey linework for the moments between pages (empty, loading,
// failure and off-map states). Photography carries the rest of the storefront.

export type FallbackState = 'empty' | 'loading' | 'error' | 'missing';

const pine = '#34483e';
const clay = '#a67356';

export function RidgeMark({
  className = 'h-6 w-7',
  strokeWidth = 8,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg viewBox="0 0 100 90" aria-hidden="true" className={className}>
      <path
        d="M13 25 50 74 88 25M18 26 35 34 53 14 73 31 83 27"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldContours({
  state = 'empty',
  className = 'w-72',
}: {
  state?: FallbackState;
  className?: string;
}) {
  const route =
    state === 'missing'
      ? 'M76 173c20-33 67-12 79-41s41-21 54-39'
      : 'M76 173c20-33 67-12 79-41s50-24 61-41 22-15 31-27';

  return (
    <svg viewBox="0 0 360 240" aria-hidden="true" className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#ccd2c2" strokeWidth=".8">
          <path d="M38 155C10 101 57 44 114 54S174 21 228 44s108 64 81 120-100 17-153 41S66 211 38 155Z" />
          <path d="M53 151C29 107 65 62 115 68s66-29 110-9 85 51 67 94-87 20-134 38-82 3-105-40Z" />
          <path d="M69 146C49 109 79 80 121 81s62-26 99-8 68 41 54 72-74 25-114 34-72 1-91-33Z" />
          <path d="M88 140c-16-28 9-48 41-46s53-21 84-7 51 31 42 54-61 25-95 26-58-3-72-27Z" />
          <path d="M110 133c-11-18 8-31 31-28s43-17 65-7 33 23 26 38-49 21-72 18-39-4-50-21Z" />
          <path d="M133 128c-6-10 6-17 23-16s32-10 45-3 15 19 8 25-33 10-48 6-22-2-28-12Z" />
        </g>
        <path
          d="M31 48h13m-6-6v12M309 191h13m-6-6v12M45 190h9m-4-4v8M304 52h9m-4-4v8"
          stroke="#bbc4b1"
          strokeWidth=".7"
        />
        <path d="M42 217h27m-27-3v6m27-6v6" stroke="#aebaa5" strokeWidth=".8" />
        <path
          d={route}
          stroke={pine}
          strokeWidth="1.7"
          strokeDasharray="3 5"
          className={state === 'loading' ? 'animate-trace' : ''}
        />
        <circle cx="76" cy="173" r="3" fill={pine} />
        {state === 'error' && (
          <>
            <circle cx="170" cy="119" r="12" fill="#fbfaf7" />
            <path d="m165 114 10 10m0-10-10 10" stroke={clay} strokeWidth="1.5" />
          </>
        )}
        {state === 'missing' && (
          <>
            <circle cx="209" cy="93" r="8" stroke={clay} strokeWidth="1.2" />
            <path d="M209 89v4m0 4v.2" stroke={clay} strokeWidth="1.3" />
          </>
        )}
        {state === 'loading' && (
          <>
            <circle
              cx="247"
              cy="64"
              r="9"
              stroke={clay}
              strokeWidth=".7"
              className="animate-beacon"
            />
            <circle cx="247" cy="64" r="3" fill={clay} />
          </>
        )}
        {state === 'empty' && (
          <g transform="translate(231 47) scale(.33)" stroke={clay} strokeWidth="4">
            <path d="M13 25 50 74 88 25" />
            <path d="M18 26 35 34 53 14 73 31 83 27" strokeWidth="2.4" />
          </g>
        )}
      </g>
    </svg>
  );
}

// Category studies: fine product sketches in the same survey linework.
const categorySketches: Record<string, { lines: string; accent: string }> = {
  all: {
    lines: 'M28 36l20.5 27L69 36M31 36l9 5 10-11 11 9 6-2',
    accent: 'M48 16v5M48 75v5M16 48h5M75 48h5',
  },
  outerwear: {
    lines: 'M40 24q8-6 16 0l8 6 8 30-7 2-4-20v32H35V42l-4 20-7-2 8-30ZM40 24q8 8 16 0M38 52h6',
    accent: 'M48 30v44',
  },
  midlayers: {
    lines: 'M40 26h16l8 4 8 30-7 2-4-20v32H35V42l-4 20-7-2 8-30ZM40 26v-4h16v4',
    accent: 'M48 22v52M52 36h6v6h-6Z',
  },
  bottoms: {
    lines: 'M36 20h24l4 56H54l-6-38-6 38H32ZM36 26h24',
    accent: 'M39 52h6M51 52h6',
  },
  baselayers: {
    lines: 'M40 24q8 6 16 0l12 6 4 34-6 1-4-26v36H34V39l-4 26-6-1 4-34Z',
    accent: 'M40 24 36 40M56 24l4 16',
  },
  shirts: {
    lines: 'M40 24l8 8 8-8 10 6 6 34-7 1-3-24v34H34V41l-3 24-7-1 6-34ZM48 32v42M36 40h7v7h-7Z',
    accent: 'M48 44v.1M48 54v.1M48 64v.1',
  },
  packs: {
    lines: 'M34 32q0-10 14-10t14 10v38q0 4-4 4H38q-4 0-4-4ZM34 36h28M39 52h18v14H39ZM44 22q4-6 8 0',
    accent: 'M42 36v8M54 36v8',
  },
  shelter: {
    lines: 'M18 70 48 26l30 44ZM48 26l-8 44M48 26l8 44M10 70h76',
    accent: 'M42 70q6-15 12 0M78 70l8-7',
  },
  sleep: {
    lines: 'M30 32q18-16 36 0v36q-18 10-36 0ZM30 44q18 6 36 0M30 56q18 6 36 0',
    accent: 'M38 30q10-6 20 0q-10 5-20 0',
  },
  trekking: {
    lines: 'M38 18l6 60M58 18l-6 60M36 18h5M55 18h5M40 68h8M48 68h8',
    accent: 'M38 18l1.6 12M58 18l-1.6 12',
  },
  footwear: {
    lines: 'M30 24h16v26q10 2 18 8 8 4 8 12v4H26v-8q4-4 4-10ZM26 74h46',
    accent: 'M46 30h-8M46 36h-8M46 42h-8',
  },
  lighting: {
    lines: 'M38 30q10-16 20 0M36 30h24v6H36ZM38 36h20v26H38ZM35 62h26v8H35Z',
    accent: 'M48 56q-5-6 0-12 5 6 0 12',
  },
  hydration: {
    lines:
      'M42 20h12v6H42ZM44 26v4h8v-4M38 36q0-6 10-6t10 6v36q0 4-4 4H42q-4 0-4-4ZM38 46h20M38 60h20',
    accent: 'M51 17a3 3 0 1 0-6 0',
  },
  'camp-kitchen': {
    lines: 'M30 42h36v18q0 8-8 8H38q-8 0-8-8ZM28 42h40M46 38h4M66 48h8M34 68l-4 8M62 68l4 8',
    accent: 'M40 32q-3-5 0-10M48 32q-3-5 0-10M56 32q-3-5 0-10',
  },
  'camp-furniture': {
    lines: 'M30 52q18 6 36 0M32 52l4-28q12-4 24 0l4 28M32 56l30 20M64 56 34 76',
    accent: 'M28 44h8M60 44h8',
  },
  accessories: {
    lines: 'M28 56q2-24 22-24 20 0 22 24M28 56q22 6 48-2 4 4-6 8-24 4-42-1ZM50 34v22',
    accent: 'M50 30v.1',
  },
};

export function CategorySketch({
  slug,
  className = 'h-20 w-20',
}: {
  slug: string;
  className?: string;
}) {
  const sketch = categorySketches[slug] ?? categorySketches.all!;

  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="48" cy="48" r="42" stroke="#d8ded0" strokeWidth=".7" />
        <path d="M6 48h4M86 48h4M48 6v4M48 86v4" stroke="#bbc4b1" strokeWidth=".7" />
        <path d={sketch.lines} stroke={pine} strokeWidth="1.6" />
        <path d={sketch.accent} stroke={clay} strokeWidth="1.6" />
      </g>
    </svg>
  );
}

// Trek landscapes are photographs, softened with one shared filter so their colour sits
// quietly with the rest of the store.
export function TrekPhoto({ id, className = '' }: { id: string; className?: string }) {
  return (
    <img
      src={`/editorial/treks/${id}.webp`}
      alt=""
      loading="lazy"
      className={`object-cover opacity-90 brightness-[1.03] contrast-[.92] saturate-[.55] sepia-[.12] ${className}`}
    />
  );
}
