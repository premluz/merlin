import { Item } from '@astryxdesign/core/Item';
import type { SectorChange } from '../../engine/liveData/marketMovers';
import { TrendDelta } from '../nodes/TrendDelta';
import styles from './EquitySectorsPanel.module.css';

interface EquitySectorsPanelProps {
  sectors: SectorChange[];
}

const BAR_WIDTH = 64;
const BAR_HEIGHT = 6;
const HALF = BAR_WIDTH / 2;
const MIN_BAR_PX = 2;

function DivergingBar({ value, maxAbs }: { value: number; maxAbs: number }) {
  const ratio = maxAbs > 0 ? Math.min(1, Math.abs(value) / maxAbs) : 0;
  const width = value === 0 ? 0 : Math.max(MIN_BAR_PX, Math.round(ratio * HALF));
  const x = value >= 0 ? HALF : HALF - width;
  const fillClass = value > 0 ? styles.barUp : value < 0 ? styles.barDown : styles.barFlat;
  return (
    <svg className={styles.bar} width={BAR_WIDTH} height={BAR_HEIGHT} viewBox={`0 0 ${BAR_WIDTH} ${BAR_HEIGHT}`} aria-hidden="true">
      <rect className={styles.track} x={0} y={1} width={BAR_WIDTH} height={BAR_HEIGHT - 2} rx={2} />
      <line className={styles.axis} x1={HALF} y1={0} x2={HALF} y2={BAR_HEIGHT} />
      {width > 0 && <rect className={fillClass} x={x} y={1} width={width} height={BAR_HEIGHT - 2} rx={1.5} />}
    </svg>
  );
}

export function EquitySectorsPanel({ sectors }: EquitySectorsPanelProps) {
  const maxAbs = Math.max(0.5, ...sectors.map((row) => Math.abs(row.averagePercent)));
  return (
    <div className={styles.rows}>
      {sectors.map((row) => (
        <Item
          key={row.sector}
          density="compact"
          className={styles.row}
          label={row.sector}
          description={`${row.count} tracked`}
          labelLines={1}
          endContent={
            <div className={styles.end}>
              <DivergingBar value={row.averagePercent} maxAbs={maxAbs} />
              <TrendDelta value={row.averagePercent} />
            </div>
          }
        />
      ))}
    </div>
  );
}
