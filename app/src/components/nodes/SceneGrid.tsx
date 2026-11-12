import type { ReactNode } from 'react';
import { Grid, type GridColumns } from '@astryxdesign/core/Grid';
import type { SceneGridProps } from '../../contracts/props/scene-grid';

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

export function SceneGrid({ columns = 1, children }: SceneGridProps & { children?: ReactNode }) {
  return (
    <Grid columns={toGridColumns(columns)} gap={4} className="sectionGap">
      {children}
    </Grid>
  );
}
