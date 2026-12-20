import { useId, useMemo } from 'react';
import type { MarketMapGroup } from '../../engine/liveData/marketMap';
import { formatSignedPercent } from '../../engine/portfolio/liveHoldingsTable';
import { MarketMapCellMark } from './MarketMapCellMark';
import { GROUP_HEADER_HEIGHT, layoutMarketMap } from './marketMapLayout';
import { useElementWidth } from './useElementWidth';
import styles from './MarketMap.module.css';

// Compact aspect ratio keeps 15-25 tickers visible as a tight breadth scan above the fold.
const HEIGHT_TO_WIDTH = 0.36;
const MIN_HEIGHT = 240;
const MAX_HEIGHT = 340;
const GROUP_LABEL_SIZE = 11;
const GROUP_LABEL_BASELINE = 14;
const CHAR_WIDTH_FACTOR = 0.6;

interface MarketMapProps {
  groups: MarketMapGroup[];
  onOpenDetail: (id: string) => void;
}

export function MarketMap({ groups, onOpenDetail }: MarketMapProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const height = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, Math.round(width * HEIGHT_TO_WIDTH)));
  const clipPrefix = useId();
  const layout = useMemo(() => (width > 0 ? layoutMarketMap(groups, width, height) : null), [groups, width, height]);
  return (
    <div ref={ref} className={styles.root}>
      {layout !== null && (
        <svg className={styles.map} width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Market map: area is market cap (scaled), colour is 24h change">
          {layout.groups.map((group, index) => {
            const clipId = `${clipPrefix}-group-${index}`;
            const headerText =
              group.deltaPercent !== undefined && `${group.label} ${formatSignedPercent(group.deltaPercent)}`.length * GROUP_LABEL_SIZE * CHAR_WIDTH_FACTOR <= group.width
                ? `${group.label} ${formatSignedPercent(group.deltaPercent)}`
                : group.label;
            return (
              <g key={group.label}>
                {headerText.length * GROUP_LABEL_SIZE * CHAR_WIDTH_FACTOR <= group.width && group.height > GROUP_HEADER_HEIGHT && (
                  <text className={styles.groupLabel} x={group.x} y={group.y + GROUP_LABEL_BASELINE} fontSize={GROUP_LABEL_SIZE}>
                    {headerText}
                  </text>
                )}
                {/* Only the sector block's outer corners round; its tiles stay square where they meet. */}
                <clipPath id={clipId}>
                  <rect className={styles.groupClip} x={group.body.x} y={group.body.y} width={group.body.width} height={group.body.height} />
                </clipPath>
                <g clipPath={`url(#${clipId})`}>
                  {group.cells.map((placed) => (
                    <MarketMapCellMark key={placed.cell.id} placed={placed} onOpenDetail={onOpenDetail} />
                  ))}
                </g>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
