import { Text } from '@astryxdesign/core/Text';
import type { TooltipContentProps } from 'recharts';
import styles from './chartCraft.module.css';

// TokenTooltip with the value written the way the chart's axis writes it
// (contribution-bars: "-$1,310.70", not "-1310.7"). Same material and rows as
// TokenTooltip, so the two cannot be told apart except by the number.
export function ValueTooltip({ active, payload, label, format }: TooltipContentProps & { format: (value: number) => string }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className={styles.tooltip}>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className={styles.tooltipRow}>
          <Text type="supporting">{entry.name}</Text>
          <Text type="supporting" hasTabularNumbers>
            {typeof entry.value === 'number' ? format(entry.value) : entry.value}
          </Text>
        </div>
      ))}
    </div>
  );
}
