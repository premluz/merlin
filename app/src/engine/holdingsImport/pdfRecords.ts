import { isPositionsHeader, mapColumns, normaliseHeader } from "./columnMap";
import type { CsvRecord } from "./csvTokenizer";

/** One run of text as the PDF places it. Origin bottom-left: larger y is higher on the page. */
export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** 1-based. */
  page: number;
}

// Used only when a font reports no height; a typical statement body size.
const FALLBACK_HEIGHT = 10;
// Two items share a line when their baselines differ by less than this
// fraction of the font height: subscripts and kerning jitter stay in the
// line, the next table row (about one full line-height away) does not.
const LINE_TOLERANCE_RATIO = 0.5;
// A gap wider than this many font heights starts a new column. A word space is
// about 0.25-0.33 em, so "Apple Inc" stays one cell; table columns are padded
// by roughly an em or more. Measured against the font, not the page, so a
// narrow European layout and a wide US one use the same rule.
const COLUMN_GAP_RATIO = 0.6;
// Below this fraction of a font height two runs touch (kerning) and join with no space.
const TOUCHING_GAP_RATIO = 0.1;
// A line with one cell is a title, footer or wrapped name fragment, never a table row.
const MIN_TABLE_FIELDS = 2;

const heightOf = (item: PdfTextItem): number => (item.height > 0 ? item.height : FALLBACK_HEIGHT);

function splitLine(items: readonly PdfTextItem[]): string[] {
  const fields: string[] = [];
  let previous: PdfTextItem | undefined;
  for (const item of items) {
    const gap = previous === undefined ? Infinity : item.x - (previous.x + previous.width);
    const reference = previous === undefined ? heightOf(item) : heightOf(previous);
    if (gap > COLUMN_GAP_RATIO * reference) fields.push(item.text);
    else if (gap > TOUCHING_GAP_RATIO * reference) fields[fields.length - 1] += ` ${item.text}`;
    else fields[fields.length - 1] += item.text;
    previous = item;
  }
  return fields;
}

function groupLines(items: readonly PdfTextItem[]): PdfTextItem[][] {
  const ordered = [...items].sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x);
  const lines: PdfTextItem[][] = [];
  for (const item of ordered) {
    const line = lines[lines.length - 1];
    const anchor = line?.[0];
    const sameLine = anchor !== undefined && anchor.page === item.page && Math.abs(anchor.y - item.y) <= LINE_TOLERANCE_RATIO * heightOf(anchor);
    if (line !== undefined && sameLine) line.push(item);
    else lines.push([item]);
  }
  return lines.map((line) => line.sort((a, b) => a.x - b.x));
}

/**
 * Turns positioned PDF text into table-like records. `line` counts every text
 * line of the document in reading order, across pages, so a skipped row can
 * be found by counting lines in the statement.
 */
export function recordsFromItems(items: readonly PdfTextItem[]): CsvRecord[] {
  const text = items.filter((item) => item.text.trim() !== "").map((item) => ({ ...item, text: item.text.trim() }));
  const records: CsvRecord[] = [];
  for (const [index, line] of groupLines(text).entries()) {
    const fields = splitLine(line);
    if (fields.length >= MIN_TABLE_FIELDS) records.push({ line: index + 1, fields });
  }
  return records;
}

const headerKey = (fields: readonly string[]): string => fields.map(normaliseHeader).join("|");

/** Statements repeat the column header on every page; keep the first, drop the copies. */
export function dropRepeatedHeaders(records: readonly CsvRecord[]): CsvRecord[] {
  const seen = new Set<string>();
  return records.filter((record) => {
    if (!isPositionsHeader(mapColumns(record.fields))) return true;
    const key = headerKey(record.fields);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
