import type { ReactNode } from 'react';
import styles from './SkeletonMask.module.css';

interface SkeletonMaskProps {
  /** The real component rendered with sample data; the CSS mask repaints it. */
  children: ReactNode;
  label?: string;
}

const DEFAULT_LABEL = 'Loading';

// inert keeps the sample content out of the tab order and the accessibility
// tree, so the live-region label is a sibling, not part of the masked tree.
export function SkeletonMask({ children, label = DEFAULT_LABEL }: SkeletonMaskProps) {
  return (
    <div className={styles.root} aria-busy="true">
      <span role="status" className={styles.label}>{label}</span>
      <div className={styles.mask} inert>
        {children}
      </div>
    </div>
  );
}
