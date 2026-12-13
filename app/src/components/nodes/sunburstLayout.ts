import { hierarchy, partition } from 'd3-hierarchy';
import type { TableDataSet } from '../../contracts/data';

export interface SunburstArc {
  /** Path from the inner ring out, joined; unique per arc. */
  key: string;
  label: string;
  /** Labels from the inner ring out to this arc, this arc's own last. */
  path: string[];
  /** 1 is the inner ring. */
  depth: number;
  value: number;
  /** Share of the whole, 0 to 1. */
  share: number;
  /** Share of the arc's parent, 0 to 1; equals share on the inner ring. */
  parentShare: number;
  startAngle: number;
  endAngle: number;
  /** Index of the arc's inner-ring ancestor, which decides its hue. */
  rootIndex: number;
}

export interface SunburstLayout {
  total: number;
  /** Number of rings actually drawn. */
  ringCount: number;
  arcs: SunburstArc[];
}

interface Tree { label: string; value?: number; children?: Tree[] }

const FULL_TURN = 2 * Math.PI;
const KEY_SEPARATOR = ' › ';

interface Leaf { path: string[]; value: number }

// A row needs a label at every ring and a positive value; anything else has
// no place in a share-of-whole chart and is left out.
function readLeaves(data: TableDataSet, levelColumns: readonly string[], valueColumn: string): Leaf[] {
  return data.rows.flatMap((row) => {
    const path = levelColumns.map((column) => String(row[column] ?? '').trim());
    const raw = row[valueColumn];
    const value = typeof raw === 'number' ? raw : Number(raw);
    return path.every((label) => label !== '') && Number.isFinite(value) && value > 0 ? [{ path, value }] : [];
  });
}

function insert(parent: Tree, path: readonly string[], value: number): void {
  const [label, ...rest] = path;
  if (label === undefined) return;
  parent.children ??= [];
  let child = parent.children.find((node) => node.label === label);
  if (child === undefined) {
    child = { label };
    parent.children.push(child);
  }
  // Two rows with the same full path are one leaf, summed.
  if (rest.length === 0) child.value = (child.value ?? 0) + value;
  else insert(child, rest, value);
}

/** Angles in radians, clockwise from twelve o'clock, as d3-shape's arc() reads them. */
export function layoutSunburst(data: TableDataSet, levelColumns: readonly string[], valueColumn: string): SunburstLayout {
  const leaves = readLeaves(data, levelColumns, valueColumn);
  const tree: Tree = { label: '' };
  for (const leaf of leaves) insert(tree, leaf.path, leaf.value);
  // partition() lays children out in input order; sorting by value first
  // puts each ring's largest share at twelve o'clock, at every depth.
  const root = hierarchy(tree).sum((node) => node.value ?? 0).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const total = root.value ?? 0;
  if (total <= 0) return { total: 0, ringCount: 0, arcs: [] };
  const laidOut = partition<Tree>().size([FULL_TURN, root.height + 1])(root);
  const roots = laidOut.children ?? [];
  const arcs = laidOut.descendants().filter((node) => node.depth > 0).map((node): SunburstArc => {
    const ancestors = node.ancestors().filter((ancestor) => ancestor.depth > 0).reverse();
    const top = ancestors[0];
    const path = ancestors.map((ancestor) => ancestor.data.label);
    const parentValue = node.parent?.value ?? 0;
    return {
      key: path.join(KEY_SEPARATOR),
      label: node.data.label,
      path,
      depth: node.depth,
      value: node.value ?? 0,
      share: (node.value ?? 0) / total,
      parentShare: parentValue > 0 ? (node.value ?? 0) / parentValue : 0,
      startAngle: node.x0,
      endAngle: node.x1,
      rootIndex: top === undefined ? 0 : roots.indexOf(top),
    };
  });
  return { total, ringCount: root.height, arcs };
}
