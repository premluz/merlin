import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { TriangleDownIcon } from './TriangleDownIcon';
import { TriangleUpIcon } from './TriangleUpIcon';
import styles from './TrendDelta.module.css';

interface TrendDeltaProps {
  value: number;
  /** `bps` for a change in a yield or rate; defaults to a percent change in a price. */
  unit?: 'percent' | 'bps';
}

function format(value: number, unit: 'percent' | 'bps'): string {
  return unit === 'bps' ? `${Math.round(value)}` : value.toFixed(2);
}

// Reusable directional trend indicator (arrow + colored percentage) — a
// financial-platform convention used across the crypto/equity table
// columns (EntityAssetTableCryptoColumns.tsx) and the Discover strips
// (EntityDiscoveryStrips.tsx), factored out once it appeared in both
// places (direct feedback, 2026-08-01).
//
// Two units since 2026-12-01 (Prem's order on the Discover review; it
// supersedes the 2026-08-01 "percentage component, no pp variant" ruling):
// a price change is a percent, coloured up/down; a yield change is in basis
// points and stays neutral, because a falling yield is a rising price and
// red on it misleads. A change that rounds to zero is grey with no arrow
// in either unit.
// No dollar-amount variant: that figure lives only on Entity Detail's own
// AssetPriceHeader, which has the room for it.
export function TrendDelta({ value, unit = 'percent' }: TrendDeltaProps) {
  const figure = format(value, unit);
  const suffix = unit === 'bps' ? ' bps' : '%';
  if (Number(figure) === 0) {
    return (
      <div className={`${styles.root} ${styles.flat}`}>
        <Text type="supporting" color="inherit" hasTabularNumbers>
          {format(0, unit)}
          {suffix}
        </Text>
      </div>
    );
  }
  const isUp = value > 0;
  const tone = unit === 'bps' ? styles.neutral : isUp ? styles.up : styles.down;
  return (
    <div className={`${styles.root} ${tone}`}>
      <Icon icon={isUp ? TriangleUpIcon : TriangleDownIcon} size="sm" color="inherit" />
      <Text type="supporting" color="inherit" hasTabularNumbers>
        {isUp ? '+' : ''}
        {figure}
        {suffix}
      </Text>
    </div>
  );
}
