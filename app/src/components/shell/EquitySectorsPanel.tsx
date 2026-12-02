import { Card } from '@astryxdesign/core/Card';
import { Item } from '@astryxdesign/core/Item';
import type { SectorChange } from '../../engine/liveData/marketMovers';
import { TrendDelta } from '../nodes/TrendDelta';
import styles from './EquitySectorsPanel.module.css';

interface EquitySectorsPanelProps {
  sectors: SectorChange[];
}

// Market Pulse side column (2026-11-29): one row per sector of the tracked
// equities with their average 24h change. There is no sector index price
// source, so no price column (Prem's call the same day). Rows are the same
// compact Item and card inset as the movers rail above it, so the two panels
// share one type scale and rhythm.
export function EquitySectorsPanel({ sectors }: EquitySectorsPanelProps) {
  return (
    <Card variant="default" padding={0} className="panelFlat">
      <div className={styles.rows}>
        {sectors.map((row) => (
          <Item
            key={row.sector}
            density="compact"
            className={styles.row}
            label={row.sector}
            description={`${row.count} tracked`}
            labelLines={1}
            endContent={<TrendDelta value={row.averagePercent} />}
          />
        ))}
      </div>
    </Card>
  );
}
