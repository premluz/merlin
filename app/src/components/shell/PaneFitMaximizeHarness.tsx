import { useRef } from 'react';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { usePaneFitCollapse } from './usePaneFitCollapse';
import { CollapsedPaneChip } from './CollapsedPaneChip';
import styles from './PaneFitCollapseHarness.module.css';

const PANE_IDS = ['pane-max'] as const;

// Maximize regression (2026-12-12): Frame hides the content column with
// display:none and gives the stack the whole row. usePaneFitCollapse used to
// count a flex gap for the hidden column, read the full-width pane as
// overflowing and collapse it to its chip. This reproduces that row: one
// hidden sibling, one pane at 100%. The pane must stay open.
export function PaneFitMaximizeHarness() {
  const rowRef = useRef<HTMLDivElement>(null);
  const collapsedPanes = useArtifactStore((state) => state.collapsedPanes);
  usePaneFitCollapse(rowRef, PANE_IDS);

  return (
    <div className={styles.frame}>
      <div ref={rowRef} className={styles.row}>
        <div className={styles.hiddenColumn}>Content</div>
        {collapsedPanes.includes('pane-max') ? (
          <CollapsedPaneChip pane="pane-max" />
        ) : (
          <div data-pane="pane-max" className={`${styles.pane} ${styles.fullPane}`}>Maximized pane</div>
        )}
      </div>
    </div>
  );
}
