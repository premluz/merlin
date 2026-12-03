import { useId, useMemo } from 'react';
import type { MarketMapGroup } from '../../engine/liveData/marketMap';
import { MarketMapCellMark } from './MarketMapCellMark';
import { GROUP_HEADER_HEIGHT, layoutMarketMap } from './marketMapLayout';
import { useElementWidth } from './useElementWidth';
import styles from './MarketMap.module.css';

// Height follows width down to a floor, below which cells get too short to label.
const HEIGHT_TO_WIDTH = 0.5;
const MIN_HEIGHT = 280;
const GROUP_LABEL_SIZE = 11;
const GROUP_LABEL_BASELINE = 14;
// Rough average glyph width as a share of font size, to drop a label its group is too narrow for.
const CHAR_WIDTH_FACTOR = 0.6;

interface MarketMapProps {
  groups: MarketMapGroup[];
  onOpenDetail: (id: string) => void;
}

// Market Pulse market map (2026-12-03, direct order, reference: a sector
// heat map): where the tracked market's value sits and which way it moved.
// Area is market cap, tint is the 24h change, groups are stock sectors plus
// crypto. A shell component, not a registry node: it opens detail pages by
// callback, which a node may not do (rule 7). Hand-drawn SVG over d3 layout
// math, like concentration-map, but laid out at its measured pixel width.
export function MarketMap({ groups, onOpenDetail }: MarketMapProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const height = Math.max(MIN_HEIGHT, Math.round(width * HEIGHT_TO_WIDTH));
  const clipPrefix = useId();
  const layout = useMemo(() => (width > 0 ? layoutMarketMap(groups, width, height) : null), [groups, width, height]);
  return (
    <div ref={ref} className={styles.root}>
      {layout !== null && (
        <svg className={styles.map} width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Market map: area is market cap, colour is 24h change">
          {layout.groups.map((group, index) => {
            const clipId = `${clipPrefix}-group-${index}`;
            return (
              <g key={group.label}>
                {group.label.length * GROUP_LABEL_SIZE * CHAR_WIDTH_FACTOR <= group.width && group.height > GROUP_HEADER_HEIGHT && (
                  <text className={styles.groupLabel} x={group.x} y={group.y + GROUP_LABEL_BASELINE} fontSize={GROUP_LABEL_SIZE}>
                    {group.label}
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
