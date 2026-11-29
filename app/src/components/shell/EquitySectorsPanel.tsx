import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import type { SectorChange } from '../../engine/liveData/marketMovers';
import { TrendDelta } from '../nodes/TrendDelta';
import styles from './EquitySectorsPanel.module.css';

interface EquitySectorsPanelProps {
  sectors: SectorChange[];
}

// Market Pulse side column (2026-11-29): one row per sector of the tracked
// equities with their average 24h change. There is no sector index price
// source, so no price column (Prem's call the same day).
export function EquitySectorsPanel({ sectors }: EquitySectorsPanelProps) {
  return (
    <Card variant="default" padding={4} className="panelFlat cardPad">
      <div className={styles.list}>
        {sectors.map((row) => (
          <div key={row.sector} className={styles.row}>
            <div className={styles.name}>
              <Text type="body" maxLines={1}>{row.sector}</Text>
              <Text type="supporting" color="secondary">{`${row.count} tracked`}</Text>
            </div>
            <TrendDelta value={row.averagePercent} />
          </div>
        ))}
      </div>
    </Card>
  );
}
