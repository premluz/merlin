import { Item } from '@astryxdesign/core/Item';
import { Timestamp } from '@astryxdesign/core/Timestamp';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { SignalFeedProps } from '../../contracts/props/signal-feed';
import { EntityLink } from './EntityLink';
import { StatusTag } from './StatusTag';
import { SEVERITY_TAG } from './severityTone';
import { SeveritySchema } from '../../contracts/severity';
import type { TableDataSet } from '../../contracts/data';
import { cellText } from './cellText';
import styles from './SignalFeed.module.css';

type EntityLinkCell = { entityId: string; label: string };

// The shared cell union. An entity headline becomes a real link (the
// subject of a signal, per node-vocabulary.md's routing rule); every other
// cell reads as text through cellText.
type Row = TableDataSet['rows'][number];

function isEntityLinkCell(value: unknown): value is EntityLinkCell {
  return typeof value === 'object' && value !== null && 'entityId' in value && 'label' in value;
}

// Chronological event stream, newest first (node-vocabulary.md). Reuses
// the generic table DataSet: the first "date"-typed column (if any) is the
// timestamp, the next column is the headline, remaining columns fold into
// the description — no assumed source/status columns, since TableDataSet
// carries no per-column semantic role beyond its declared type.
export function SignalFeed({ title, data }: SignalFeedProps) {
  if (data.rows.length === 0) {
    return <EmptyState title="No signals" description="No events returned for this query." />;
  }

  const dateColumn = data.columns.find((column) => column.type === 'date');
  const otherColumns = data.columns.filter((column) => column.key !== dateColumn?.key);
  const severityColumn = otherColumns.find((column) => column.type === 'severity');
  const [headlineColumn, ...detailColumns] = otherColumns.filter((column) => column.key !== severityColumn?.key);

  const rows: Row[] = dateColumn
    ? [...data.rows].sort((a, b) => String(b[dateColumn.key] ?? '').localeCompare(String(a[dateColumn.key] ?? '')))
    : data.rows;

  return (
    // minWidth:0 overrides CSS Grid's own min-width:auto default — without
    // it, a long description refuses to wrap/truncate and instead forces
    // this whole grid track (and the Panel/dashboard-layout cell it sits
    // in) wider than its allotted space, expanding the pane rather than
    // adapting to it (reported live, screenshotted).
    <div style={{ display: 'grid', gap: 'var(--space-4)', minWidth: 0 }}>
      {title && <Text type="label">{title}</Text>}
      {rows.map((row, index) => {
        const headlineValue = headlineColumn ? row[headlineColumn.key] : undefined;
        const label =
          headlineColumn?.type === 'entity' && isEntityLinkCell(headlineValue) ? (
            <EntityLink entityId={headlineValue.entityId} label={headlineValue.label} />
          ) : (
            cellText(headlineValue)
          );
        const severity = severityColumn ? SeveritySchema.safeParse(row[severityColumn.key]) : undefined;
        return (
          <Item
            key={`${index}-${headlineColumn ? cellText(row[headlineColumn.key]) : ''}`}
            density="compact"
            label={label}
            description={detailColumns.map((column) => cellText(row[column.key])).join(' · ')}
            descriptionLines={2}
            {...(severity?.success ? { startContent: <span className={styles.severity}><StatusTag {...SEVERITY_TAG[severity.data]} /></span> } : {})}
            endContent={
              dateColumn && row[dateColumn.key] != null ? (
                <Timestamp value={String(row[dateColumn.key])} format="date" />
              ) : undefined
            }
          />
        );
      })}
    </div>
  );
}
