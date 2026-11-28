import { Children, type ReactNode } from 'react';
import { Grid, GridSpan, type GridColumns } from '@astryxdesign/core/Grid';
import type { SceneGridProps } from '../../contracts/props/scene-grid';
import styles from './SceneGrid.module.css';

// exactOptionalPropertyTypes: the Zod-inferred shape carries `max?: number |
// undefined`, which Astryx's GridColumns rejects — unset keys are omitted
// rather than passed through as undefined.
function toGridColumns(columns: NonNullable<SceneGridProps['columns']>): GridColumns {
  if (typeof columns === 'number') return columns;
  const { minWidth, max, repeat } = columns;
  return {
    minWidth,
    ...(max !== undefined ? { max } : {}),
    ...(repeat !== undefined ? { repeat } : {}),
  };
}

export function SceneGrid({ columns = 1, spans, children }: SceneGridProps & { children?: ReactNode }) {
  // Without spans the output is exactly what it always was: children straight into the Grid.
  if (spans === undefined) {
    return (
      <Grid columns={toGridColumns(columns)} gap={4} className="sectionGap">
        {children}
      </Grid>
    );
  }
  return (
    <div className={styles.container}>
      <Grid columns={toGridColumns(columns)} gap={4} className={`${styles.grid} sectionGap`}>
        {Children.toArray(children).map((child, index) => (
          <GridSpan key={index} columns={spans[index] ?? 1}>
            {child}
          </GridSpan>
        ))}
      </Grid>
    </div>
  );
}
