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

// Placeholder mark set in app/public/logos/ for fictional universe entities
// that have no real brand mark in REAL_LOGO_FILES. Listed explicitly rather
// than globbed: Vite/Storybook don't process public/ through the module graph.
const LOGO_FILES = [
  'logoipsum-11.svg',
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

const SIZES = { default: styles.default ?? '', large: styles.large ?? '' } as const;

// Exported so other logo surfaces (Market Pulse's AvatarGroup, NewsAssetTag)
// show the same mark an entity has everywhere else: real stock/crypto PNG for
// real assets, hashed placeholder SVG for fictional universe entities.
export function assetLogoSrc(id: string): string {
  const real = REAL_LOGO_FILES.get(id);
  if (real !== undefined) return `/logos/assets/${real}`;
  return `/logos/${LOGO_FILES[hashToIndex(id, LOGO_FILES.length)]}`;
}

interface AssetLogoProps {
  id: string;
  size?: keyof typeof SIZES;
  // Real remote logo (live mode). When present it replaces the local mark,
  // and a load failure shows the neutral swatch rather than a placeholder mark.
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
