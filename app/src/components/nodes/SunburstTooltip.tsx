import { useLayoutEffect, useRef } from 'react';
import { Text } from '@astryxdesign/core/Text';
import chartStyles from './chartCraft.module.css';
import styles from './AllocationSunburst.module.css';

export interface SunburstTooltipRow { label: string; value: string }

/** Where the tooltip hangs from, in the chart box: a CSS length or percentage per axis. */
export interface SunburstTooltipAnchor {
  left: string;
  top: string;
  /** Open to the left / above the anchor, so it stays on the chart's side of the pointer. */
  flipX: boolean;
  flipY: boolean;
}

interface SunburstTooltipProps {
  title: string;
  context?: string;
  rows: readonly SunburstTooltipRow[];
  anchor: SunburstTooltipAnchor;
}

// The allocation-sunburst's hover/focus readout, styled and placed as the
// recharts charts' tooltips are: beside the pointer, flipping at the far
// half. The anchor is set through custom properties on the element (as
// PriceAxisOverlay does), never an inline style prop.
export function SunburstTooltip({ title, context, rows, anchor }: SunburstTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current?.style.setProperty('--tip-x', anchor.left);
    ref.current?.style.setProperty('--tip-y', anchor.top);
  }, [anchor.left, anchor.top]);

  const placement = `${anchor.flipX ? styles.tipLeft : styles.tipRight} ${anchor.flipY ? styles.tipUp : styles.tipDown}`;
  return (
    <div ref={ref} className={`${chartStyles.tooltip} ${styles.tip} ${placement}`} aria-hidden="true">
      <Text type="supporting" weight="semibold">{title}</Text>
      {context !== undefined && <Text type="supporting" color="secondary">{context}</Text>}
      {rows.map((row) => (
        <div key={row.label} className={chartStyles.tooltipRow}>
          <Text type="supporting" color="secondary">{row.label}</Text>
          <Text type="supporting" hasTabularNumbers>{row.value}</Text>
        </div>
      ))}
    </div>
  );
}
