import { isLedgerHeader, isPositionsHeader, mapColumns, missingRequired, type ColumnMap } from "./columnMap";
import { readCsvRow } from "./csvRow";
import { detectDelimiter, isBlankRecord, tokenizeCsv, type CsvRecord } from "./csvTokenizer";
import { mergePositions, type PositionDraft } from "./mergePositions";
import { detectDecimalSeparator } from "./parseNumber";
import type { HoldingsFileFormat, HoldingsParseResult, SkippedRow } from "./types";

// Schwab puts two preamble lines above its header; the limit only bounds the
// search in a file that has no header at all.
const HEADER_SEARCH_LIMIT = 30;
const LEDGER_REASON =
  "This looks like a transaction history (dated buy/sell rows). Export your current positions or holdings instead.";

type HeaderSearch =
  | { kind: "found"; index: number; map: ColumnMap }
  | { kind: "ledger" }
  | { kind: "missing"; missing: string[] };

function findHeader(records: readonly CsvRecord[]): HeaderSearch {
  let fewestMissing = missingRequired({});
  for (const [index, record] of records.slice(0, HEADER_SEARCH_LIMIT).entries()) {
    const map = mapColumns(record.fields);
    if (isLedgerHeader(map)) return { kind: "ledger" };
    if (isPositionsHeader(map)) return { kind: "found", index, map };
    const missing = missingRequired(map);
    if (missing.length < fewestMissing.length) fewestMissing = missing;
  }
  return { kind: "missing", missing: fewestMissing };
}

// The table ends at the first blank line: Fidelity follows it with a
// free-text disclaimer that is not data.
function dataRecords(records: readonly CsvRecord[], headerIndex: number): CsvRecord[] {
  const body = records.slice(headerIndex + 1);
  const end = body.findIndex(isBlankRecord);
  return end === -1 ? body : body.slice(0, end);
}

export interface PositionsFromRecordsOptions {
  /** Wording for "no header found"; the CSV wording talks about delimiters and exports. */
  missingHeader?: (missing: string[]) => string;
  /**
   * Skip (loudly) any row whose field count differs from the header's. A PDF
   * drops empty cells entirely, so a short row's columns would shift left and
   * the wrong value would be read as the quantity.
   */
  requireHeaderWidth?: boolean;
}

const csvMissingHeader = (missing: string[]): string =>
  `No positions header found: missing ${missing.join(" and ")} column. Is this a positions export?`;

/** Header search, row mapping and merge over already-tokenised records. */
export function positionsFromRecords(
  records: readonly CsvRecord[],
  format: HoldingsFileFormat,
  options: PositionsFromRecordsOptions = {},
): HoldingsParseResult {
  const header = findHeader(records);
  if (header.kind === "ledger") return { ok: false, reason: LEDGER_REASON };
  if (header.kind === "missing") return { ok: false, reason: (options.missingHeader ?? csvMissingHeader)(header.missing) };
  const headerWidth = records[header.index]?.fields.length ?? 0;
  const rows = dataRecords(records, header.index);
  const decimal = detectDecimalSeparator(rows.flatMap((record) => record.fields));
  const drafts: PositionDraft[] = [];
  const skipped: SkippedRow[] = [];
  for (const record of rows) {
    if (options.requireHeaderWidth === true && record.fields.length !== headerWidth) {
      skipped.push({ line: record.line, reason: `row has ${record.fields.length} columns, the header has ${headerWidth}; not guessed` });
      continue;
    }
    const outcome = readCsvRow(record, header.map, decimal);
    if (outcome.kind === "position") drafts.push(outcome.draft);
    else skipped.push(outcome.row);
  }
  const merged = mergePositions(drafts);
  return { ok: true, format, positions: merged.positions, skipped: [...skipped, ...merged.skipped] };
}

export function parseCsvPositions(text: string): HoldingsParseResult {
  const delimiter = detectDelimiter(text);
  if (delimiter === undefined) return { ok: false, reason: "The file is not a table: no comma, semicolon or tab separated columns found." };
  return positionsFromRecords(tokenizeCsv(text, delimiter), "csv");
}
