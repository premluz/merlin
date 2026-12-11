import { Table, proportional, type TablePlugin } from '@astryxdesign/core/Table';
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
type FigureCell = { value: number; label: string; limit?: number | undefined };
type Row = Record<string, string | number | boolean | null | SparklinePoints | EntityLinkCell | FigureCell>;

// An entity cell carries a name ("AAPL · Apple Inc.") beside short figures;
// twice the share keeps it on one line where the figures have room to spare.
const ENTITY_COLUMN_SHARE = 2;
const DEFAULT_COLUMN_SHARE = 1;
// A change cell may pair an amount with a percent ("+$4,111.68 (+8.53%)"),
// twice as long as a lone figure; its column widens with its longest label so
// the pair stays on one line. One share holds about this many characters at
// a full-width card (Phase 38, measured on Portfolio's Holdings and Largest
// holdings tables). Below that width the pair still wraps rather than clip.
const CHANGE_CHARS_PER_SHARE = 12;
const MAX_CHANGE_SHARE = ENTITY_COLUMN_SHARE;
const END_ALIGNED: ReadonlySet<string> = new Set(['number', 'change']);
const FULL_SHARE = 1;

function longestLabel(rows: readonly Row[], key: string): number {
  return rows.reduce((longest, row) => {
    const value = row[key];
    return isFigureCell(value) ? Math.max(longest, value.label.length) : longest;
  }, 0);
}

function columnShare(column: DataTableProps['data']['columns'][number], rows: readonly Row[]): number {
  if (column.type === 'entity') return ENTITY_COLUMN_SHARE;
  if (column.type !== 'change') return DEFAULT_COLUMN_SHARE;
  return Math.min(MAX_CHANGE_SHARE, Math.max(DEFAULT_COLUMN_SHARE, longestLabel(rows, column.key) / CHANGE_CHARS_PER_SHARE));
}

// Footer rows (cash, a total) are told apart by position after the body; the
// row is marked with a data attribute and styled from the stylesheet.
type RowRole = 'body' | 'footer' | 'total';
const roleOf = (index: number, bodyCount: number, rowCount: number): RowRole =>
  index < bodyCount ? 'body' : index === rowCount - 1 ? 'total' : 'footer';

function footerPlugin(bodyCount: number, rowCount: number): TablePlugin<Row> {
  return {
    transformBodyRow: (props, _item, index) => {
      const role = roleOf(index, bodyCount, rowCount);
      if (role === 'body') return props;
      return { ...props, htmlProps: { ...props.htmlProps, 'data-row-role': role, ...(index === bodyCount ? { 'data-footer-start': '' } : {}) } };
    },
  };
}

// Footer ink comes from the row's stylesheet rule, so its text inherits.
const TEXT_BY_ROLE = {
  body: {},
  footer: { color: 'inherit' },
  total: { color: 'inherit', weight: 'semibold' },
} as const;

function isEntityLinkCell(value: unknown): value is EntityLinkCell {
  return typeof value === 'object' && value !== null && 'entityId' in value && 'label' in value;
}

function isFigureCell(value: unknown): value is FigureCell {
  return typeof value === 'object' && value !== null && 'value' in value && typeof value.value === 'number' && 'label' in value;
}

function ChangeText({ cell, role }: { cell: FigureCell; role: RowRole }) {
  const tone = cell.value > 0 ? styles.up : cell.value < 0 ? styles.down : undefined;
  return (
    <span className={tone}>
      <Text type="body" color="inherit" hasTabularNumbers {...(role === 'total' ? { weight: TEXT_BY_ROLE.total.weight } : {})}>
        {cell.label}
      </Text>
    </span>
  );
}

// share column (Phase 31): a part of a whole. `value` is the fraction (0 to 1)
// that sizes the bar; `label` is the figure printed beside it. `scale` (the
// column's) is the fraction a full track stands for, and a cell's `limit` is
// marked on the track; past it the fill takes the alert hue (Phase 38).
function ShareBar({ cell, scale }: { cell: FigureCell; scale: number }) {
  const fraction = Math.min(FULL_SHARE, Math.max(0, cell.value / scale));
  const tick = cell.limit === undefined ? null : cell.limit / scale;
  const isOver = cell.limit !== undefined && cell.value > cell.limit;
  return (
    <span className={styles.share}>
      <span className={styles.shareBar}>
        <svg className={styles.shareTrack} viewBox={`0 0 ${FULL_SHARE} ${FULL_SHARE}`} preserveAspectRatio="none" aria-hidden="true">
          <rect className={isOver ? styles.shareFillOver : styles.shareFill} width={fraction} height={FULL_SHARE} />
        </svg>
        {tick !== null && tick <= FULL_SHARE && (
          <svg className={styles.shareLimit} viewBox={`0 0 ${FULL_SHARE} ${FULL_SHARE}`} preserveAspectRatio="none" aria-hidden="true">
            <line className={styles.shareLimitTick} x1={tick} x2={tick} y1={0} y2={FULL_SHARE} />
          </svg>
        )}
      </span>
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
  const footer = data.footer ?? [];
  const rows = [...data.rows, ...footer];
  const roles = new Map<Row, RowRole>(rows.map((row, index) => [row, roleOf(index, data.rows.length, rows.length)]));
  const plugins = footer.length === 0 ? undefined : { footer: footerPlugin(data.rows.length, rows.length) };

  const columns = data.columns.map((column) => ({
    key: column.key,
    header: column.label,
    width: proportional(columnShare(column, rows)),
    align: END_ALIGNED.has(column.type) ? ('end' as const) : ('start' as const),
    renderCell: (row: Row) => {
      const value = row[column.key];
      const role = roles.get(row) ?? 'body';
      if (column.type === 'sparkline') {
        return Array.isArray(value) ? <Sparkline points={value} /> : null;
      }
      if (column.type === 'entity' && isEntityLinkCell(value)) {
        return <EntityLink entityId={value.entityId} label={value.label} />;
      }
      if (column.type === 'change' && isFigureCell(value)) return <ChangeText cell={value} role={role} />;
      if (column.type === 'share' && isFigureCell(value)) return <ShareBar cell={value} scale={column.scale ?? FULL_SHARE} />;
      if (column.type === 'severity') {
        const severity = SeveritySchema.safeParse(value);
        return severity.success ? <StatusTag {...SEVERITY_TAG[severity.data]} /> : null;
      }
      return (
        <Text type="body" hasTabularNumbers={column.type === 'number'} {...TEXT_BY_ROLE[role]}>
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
        data={rows}
        columns={columns}
        {...(plugins === undefined ? {} : { plugins })}
        density="compact"
        dividers="rows"
        textOverflow="wrap"
        hasHover
      />
    </div>
  );
}
