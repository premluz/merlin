import { hierarchy, treemap, treemapSquarify } from 'd3-hierarchy';
import type { MarketMapCell, MarketMapGroup } from '../../engine/liveData/marketMap';

// All in CSS pixels: the map is laid out at its measured width, so type
// stays at real sizes instead of scaling with a viewBox.
export const GROUP_HEADER_HEIGHT = 20;
// Wider than the header's own space under a label, so each sector label
// reads as belonging to the tiles below it, not the block above.
const GROUP_GAP = 10;
const CELL_GAP = 1;
const GROUP_DEPTH = 1;
// Damped power scaling keeps mega-caps largest while making 15-25 mid-cap tiles readable.
const AREA_EXPONENT = 0.72;

interface Datum {
  label?: string;
  deltaPercent?: number;
  cell?: MarketMapCell;
  children?: Datum[];
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedGroup extends Box {
  label: string;
  deltaPercent?: number;
  /** The group's tiles area, below its header strip. */
  body: Box;
  cells: PlacedCell[];
}

export interface PlacedCell extends Box {
  cell: MarketMapCell;
}

export interface MarketMapLayout {
  groups: PlacedGroup[];
}

// d3-hierarchy's squarify (math only, same standing as concentration-map's
// layout). Groups arrive sorted largest first, which squarify's aspect
// ratios assume. Each group keeps a header strip for its label.
export function layoutMarketMap(groups: MarketMapGroup[], width: number, height: number): MarketMapLayout {
  const tree: Datum = {
    children: groups.map((group) => ({
      label: group.label,
      ...(group.deltaPercent !== undefined ? { deltaPercent: group.deltaPercent } : {}),
      children: group.cells.map((cell) => ({ cell })),
    })),
  };
  const root = hierarchy<Datum>(tree, (datum) => datum.children ?? null).sum((datum) =>
    datum.cell ? Math.pow(datum.cell.marketCap, AREA_EXPONENT) : 0,
  );
  const laidOut = treemap<Datum>()
    .size([width, height])
    .tile(treemapSquarify)
    .paddingInner((node) => (node.depth === GROUP_DEPTH ? CELL_GAP : GROUP_GAP))
    .paddingTop((node) => (node.depth === GROUP_DEPTH ? GROUP_HEADER_HEIGHT : 0))(root);
  const box = (node: { x0: number; y0: number; x1: number; y1: number }): Box => ({ x: node.x0, y: node.y0, width: node.x1 - node.x0, height: node.y1 - node.y0 });
  return {
    groups: (laidOut.children ?? []).map((node) => {
      const outer = box(node);
      return {
        label: node.data.label ?? '',
        ...(node.data.deltaPercent !== undefined ? { deltaPercent: node.data.deltaPercent } : {}),
        ...outer,
        body: { ...outer, y: outer.y + GROUP_HEADER_HEIGHT, height: Math.max(0, outer.height - GROUP_HEADER_HEIGHT) },
        cells: node.leaves().flatMap((leaf) => (leaf.data.cell === undefined ? [] : [{ cell: leaf.data.cell, ...box(leaf) }])),
      };
    }),
  };
}
