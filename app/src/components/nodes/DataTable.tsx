import { Table, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { DataTableProps } from '../../contracts/props/data-table';
import { Sparkline } from './Sparkline';
import { EntityLink } from './EntityLink';
import { StatusTag } from './StatusTag';
import { SEVERITY_TAG } from './severityTone';
import { SeveritySchema } from '../../contracts/severity';
import styles from './DataTable.module.css';

type SparklinePoints = { x: string; y: number }[];
type EntityLinkCell = { entityId: string; label: string };
// change column (2026-11-26): a signed figure whose direction is read from
// `value`, never parsed back out of the formatted `label`.
type ChangeCell = { value: number; label: string };
type Row = Record<string, string | number | boolean | null | SparklinePoints | EntityLinkCell | ChangeCell>;

// An entity cell carries a name ("AAPL · Apple Inc.") beside short figures;
// twice the share keeps it on one line where the figures have room to spare.
const ENTITY_COLUMN_SHARE = 2;
const DEFAULT_COLUMN_SHARE = 1;
const END_ALIGNED: ReadonlySet<string> = new Set(['number', 'change']);
const FULL_SHARE = 1;

function isEntityLinkCell(value: unknown): value is EntityLinkCell {
  return typeof value === 'object' && value !== null && 'entityId' in value && 'label' in value;
}

function isChangeCell(value: unknown): value is ChangeCell {
  return typeof value === 'object' && value !== null && 'value' in value && typeof value.value === 'number' && 'label' in value;
}

function ChangeText({ cell }: { cell: ChangeCell }) {
  const tone = cell.value > 0 ? styles.up : cell.value < 0 ? styles.down : undefined;
  return (
    <span className={tone}>
      <Text type="body" color="inherit" hasTabularNumbers>
        {cell.label}
      </Text>
    </span>
  );
}

// share column (Phase 31): a part of a whole. `value` is the fraction (0 to 1)
// that sizes the bar; `label` is the figure printed beside it. Same cell
// shape as a change cell, read by column type.
function ShareBar({ cell }: { cell: ChangeCell }) {
  const fraction = Math.min(FULL_SHARE, Math.max(0, cell.value));
  return (
    <span className={styles.share}>
      <svg className={styles.shareTrack} viewBox={`0 0 ${FULL_SHARE} ${FULL_SHARE}`} preserveAspectRatio="none" aria-hidden="true">
        <rect className={styles.shareFill} width={fraction} height={FULL_SHARE} />
      </svg>
      <span className={styles.shareLabel}>
        <Text type="body" hasTabularNumbers>
          {cell.label}
        </Text>
      </span>
    </span>
  );
}

// Visual register adopted from Astryx's table-page template
// (.astryx-scratch/table-page/page.tsx lines 428-435): hasHover added (a
// real missing affordance — row hover highlight). density stays
// "compact", not the template's "balanced" — node-vocabulary.md's
// data-table entry specifies "Dense rows" as ratified law, which the
// template's own density choice doesn't override. The count-label
// caption mirrors PowerSearch's own "N results" convention (confirmed
// via `astryx component PowerSearch --dense`) — PowerSearch itself is
// out of scope per this work order (no search/filter/toolbar), so the
// count is a plain Text line rather than routed through that component.
export function DataTable({ data, hasCount = true }: DataTableProps) {
  if (data.rows.length === 0) {
    return <EmptyState title="No matching rows" description="No records returned for this query." />;
  }

  const columns = data.columns.map((column) => ({
    key: column.key,
    header: column.label,
    width: proportional(column.type === 'entity' ? ENTITY_COLUMN_SHARE : DEFAULT_COLUMN_SHARE),
    align: END_ALIGNED.has(column.type) ? ('end' as const) : ('start' as const),
    renderCell: (row: Row) => {
      const value = row[column.key];
      if (column.type === 'sparkline') {
        return Array.isArray(value) ? <Sparkline points={value} /> : null;
      }
      if (column.type === 'entity' && isEntityLinkCell(value)) {
        return <EntityLink entityId={value.entityId} label={value.label} />;
      }
      if (column.type === 'change' && isChangeCell(value)) return <ChangeText cell={value} />;
      if (column.type === 'share' && isChangeCell(value)) return <ShareBar cell={value} />;
      if (column.type === 'severity') {
        const severity = SeveritySchema.safeParse(value);
        return severity.success ? <StatusTag {...SEVERITY_TAG[severity.data]} /> : null;
      }
      return (
        <Text type="body" hasTabularNumbers={column.type === 'number'}>
          {value === null || value === undefined ? '—' : String(value)}
        </Text>
      );
    },
  }));

  return (
    <div className={styles.root}>
      {hasCount && (
        <Text type="supporting" color="secondary">
          {data.rows.length} result{data.rows.length === 1 ? '' : 's'}
        </Text>
      )}
      <Table<Row>
        data={data.rows}
        columns={columns}
        density="compact"
        dividers="rows"
        textOverflow="wrap"
        hasHover
      />
    </div>
  );
}
