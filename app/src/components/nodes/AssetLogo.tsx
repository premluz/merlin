import { useState } from 'react';
import { REAL_LOGO_FILES } from './assetLogoFiles';
import styles from './AssetLogo.module.css';

// Matches the six --viz-N swatch rules in AssetLogo.module.css.
const VIZ_SWATCH_COUNT = 6;

function hashToIndex(id: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % length;
}

// Placeholder mark set dropped into app/public/logos/ (2026-07-26,
// generic — no correspondence to any specific entity, unlike a real
// brand-logo drop would have). Listed explicitly rather than globbed:
// Vite/Storybook don't process public/ through the module graph, so
// there's no `import.meta.glob` reach into it at build or runtime — this
// list is the source of truth and must be kept in sync by hand if files
// are added or removed.
const LOGO_FILES = [
  'logoipsum-11.svg',
  'logoipsum-23.svg',
  'logoipsum-42.svg',
  'logoipsum-55.svg',
  'logoipsum-357.svg',
  'logoipsum-359.svg',
  'logoipsum-365.svg',
  'logoipsum-368.svg',
  'logoipsum-370.svg',
  'logoipsum-374.svg',
  'logoipsum-376.svg',
  'logoipsum-381.svg',
  'logoipsum-383.svg',
  'logoipsum-386.svg',
  'logoipsum-394.svg',
  'logoipsum-396.svg',
  'logoipsum-407.svg',
  'logoipsum-411.svg',
  'logoipsum-413.svg',
  'logoipsum-417.svg',
  'logoipsum-427.svg',
  'logoipsum-429.svg',
  'logoipsum-431.svg',
  'logoipsum-433.svg',
  'logoipsum-434.svg',
  'logoipsum-436.svg',
] as const;

// Per-entity logo (2026-07-26, direct feedback: "add to each entity
// different"). Same id-hash approach already used for the swatch
// fallback below, applied to a fixed file list instead of a token list —
// deterministic (the same entity always gets the same mark, stable
// across renders/sessions) and spreads entities across the available set
// rather than clustering. With ~26 marks and more entities than that,
// some repeats are unavoidable (pigeonhole) — swapping the hash for a
// full-list-position assignment would remove that, but requires knowing
// every OTHER entity's id too, which breaks this component's one-prop,
// standalone shape for a marginal gain over a big universe.
// Falls back to the original deterministic color swatch (direct
// feedback, 2026-07-20) if a file ever 404s, rather than a broken-image
// icon. A letter monogram was considered for that fallback and dropped:
// no "text on a colored fill" token exists anywhere in this stack, and
// inventing one would mean guessing per-hue contrast rather than
// proposing a real token.
// size (Phase 21): additive, defaults to the original 32/24 pair so
// every existing call site (grid/table/strip rows) is unaffected —
// 'large' is Entity Detail's own identity header, sized up per the
// architect's own ruling (reuse AssetLogo.tsx, not new per-asset
// artwork) rather than a new component.
const SIZES = { default: styles.default ?? '', large: styles.large ?? '' } as const;

// Exported so other logo surfaces (the stacked Avatar group on Market Pulse)
// show the same mark an entity has everywhere else.
// A real asset shows its own brand mark; the fictional cast keeps a hashed
// placeholder.
export function assetLogoSrc(id: string): string {
  const real = REAL_LOGO_FILES.get(id);
  if (real !== undefined) return `/logos/assets/${real}`;
  return `/logos/${LOGO_FILES[hashToIndex(id, LOGO_FILES.length)]}`;
}

interface AssetLogoProps {
  id: string;
  size?: keyof typeof SIZES;
  // Real remote logo (live mode). When present it replaces the placeholder
  // mark, and a load failure shows the neutral swatch rather than a fake
  // placeholder brand mark on a real asset.
  src?: string;
}

export function AssetLogo({ id, size = 'default', src }: AssetLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveSrc = src ?? assetLogoSrc(id);
  const sizeClass = SIZES[size];

  if (failedSrc === effectiveSrc) {
    return <div className={`${sizeClass} ${styles.fallback ?? ''}`} data-viz={hashToIndex(id, VIZ_SWATCH_COUNT)} />;
  }

  const handleError = () => {
    if (src !== undefined) console.error(`AssetLogo: failed to load logo for "${id}" from ${src}`);
    setFailedSrc(effectiveSrc);
  };

  // Outer box stays the same 32x32 slot the swatch fallback uses (layout
  // consistency across grid/table/strip rows); the mark itself renders at
  // 24x24, centered inside it — placeholders are SVGs of varying padding
  // and real logos are rasters of varying padding, so sizing down with
  // breathing room (object-fit: contain, never cropped) reads cleaner than
  // stretching edge-to-edge.
  return (
    <div className={`${sizeClass} ${styles.box ?? ''}`}>
      {src !== undefined ? (
        <img className={styles.mark ?? ''} src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={handleError} />
      ) : (
        <img className={styles.mark ?? ''} src={effectiveSrc} alt="" onError={handleError} />
      )}
    </div>
  );
}
