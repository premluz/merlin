import type { AxisMark, PriceAxis } from './usePriceAxis';
import styles from './PriceAxisOverlay.module.css';

// Price labels drawn over the chart pane's right edge (see usePriceAxis). Not
// a registry node — PriceChartCanvas renders it. Each mark's offset is a
// custom property the stylesheet positions by.
interface PriceAxisOverlayProps {
  axis: PriceAxis;
  trend: 'up' | 'down';
}

const placeAt = (y: number) => (element: HTMLElement | null) => {
  element?.style.setProperty('--axis-y', `${y}px`);
};

function Mark({ mark, className }: { mark: AxisMark; className: string | undefined }) {
  return <span ref={placeAt(mark.y)} className={className}>{mark.label}</span>;
}

export function PriceAxisOverlay({ axis, trend }: PriceAxisOverlayProps) {
  return (
    <div className={styles.axis} aria-hidden="true">
      {axis.ticks.map((tick) => <Mark key={tick.label} mark={tick} className={styles.tick} />)}
      {axis.last && <Mark mark={axis.last} className={`${styles.last} ${trend === 'up' ? styles.up : styles.down}`} />}
    </div>
  );
}
