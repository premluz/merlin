import type { ReactNode } from 'react';
import { Text } from '@astryxdesign/core/Text';
import type { AssetPriceHeaderProps } from '../../contracts/props/asset-price-header';
import styles from './AssetPriceHeader.module.css';

function formatDelta(abs: number, pct: number): string {
  const sign = abs >= 0 ? '+' : '';
  return `${sign}${abs.toFixed(2)} (${sign}${pct.toFixed(2)}%)`;
}

// "What is this asset worth right now, and how has that changed?"
// (node-vocabulary.md, Phase 20) — last price and signed delta. The as-of
// date, day range and after-hours line are hidden (2026-11-07, direct order);
// the schema still carries them, so showing them again is a render change only. A plain
// directional color on the delta (ok/alert) is a fact, not a CTA —
// principle 2's own line, restated in this section's own non-goal note.
//
// periodSelector (2026-08-30, direct feedback: move TrendChart's period
// selector to top-right, same row as the price/delta) — a plain-TS extra
// prop alongside the Zod-typed ones, same precedent as TimeSeries.tsx's
// own xTicks/xTickFormatter: this node IS registered (registry.ts), but
// carries no scene-JSON usage today, and a ReactNode can never be
// Zod/JSON-validated, so it stays out of AssetPriceHeaderPropsSchema and
// is only ever supplied by a literal React caller (AssetOverviewTab.tsx),
// never by the registry/bind path.
export function AssetPriceHeader({
  lastPrice,
  changeAbs,
  changePct,
  periodSelector,
}: AssetPriceHeaderProps & { periodSelector?: ReactNode }) {
  const isUp = changeAbs >= 0;
  // Whole and fractional parts set apart (2026-11-12, reference: Mercury) —
  // the eye wants the magnitude first; the cents are detail.
  const [whole = '0', cents = '00'] = lastPrice.toFixed(2).split('.');
  return (
    <div className={styles.root}>
      <div className={styles.priceRow}>
        <div className={styles.priceRowStart}>
          <Text type="display-2" hasTabularNumbers>
            ${whole}
            <span className={styles.cents}>.{cents}</span>
          </Text>
          <Text type="body" weight="medium" hasTabularNumbers className={isUp ? styles.deltaOk : styles.deltaAlert}>
            {formatDelta(changeAbs, changePct)}
          </Text>
        </div>
        {periodSelector}
      </div>
    </div>
  );
}
