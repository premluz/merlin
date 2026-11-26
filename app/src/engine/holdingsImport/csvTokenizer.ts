// RFC 4180 reader for broker exports. Records keep their 1-based source line
// so a skipped row can point the user at the exact line in their file, even
// when quoted fields span several lines.

export interface CsvRecord {
  line: number;
  fields: string[];
}

const QUOTE = '"';
const BYTE_ORDER_MARK = "﻿";
// Tab and semicolon first: a European file's decimal commas would otherwise
// make "," look like a plausible delimiter.
const DELIMITER_CANDIDATES = ["\t", ";", ","] as const;
export type CsvDelimiter = (typeof DELIMITER_CANDIDATES)[number];
const MIN_FIELDS_FOR_TABLE = 2;

interface TokenizerState {
  records: CsvRecord[];
  fields: string[];
  field: string;
  inQuotes: boolean;
  line: number;
  recordLine: number;
}

function endRecord(state: TokenizerState): void {
  state.fields.push(state.field);
  state.records.push({ line: state.recordLine, fields: state.fields });
  state.fields = [];
  state.field = "";
}

function readQuoted(state: TokenizerState, char: string, next: string | undefined): number {
  if (char !== QUOTE) {
    if (char === "\n") state.line += 1;
    state.field += char;
    return 1;
  }
  if (next === QUOTE) {
    state.field += QUOTE;
    return 2;
  }
  state.inQuotes = false;
  return 1;
}

function readUnquoted(state: TokenizerState, char: string, next: string | undefined, delimiter: CsvDelimiter): number {
  if (char === QUOTE && state.field === "") {
    state.inQuotes = true;
  } else if (char === delimiter) {
    state.fields.push(state.field);
    state.field = "";
  } else if (char === "\r" || char === "\n") {
    endRecord(state);
    state.line += 1;
    state.recordLine = state.line;
    return char === "\r" && next === "\n" ? 2 : 1;
  } else {
    state.field += char;
  }
  return 1;
}

export function tokenizeCsv(text: string, delimiter: CsvDelimiter): CsvRecord[] {
  const source = text.startsWith(BYTE_ORDER_MARK) ? text.slice(BYTE_ORDER_MARK.length) : text;
  const state: TokenizerState = { records: [], fields: [], field: "", inQuotes: false, line: 1, recordLine: 1 };
  let index = 0;
  while (index < source.length) {
    const char = source.charAt(index);
    const next = source[index + 1];
    index += state.inQuotes ? readQuoted(state, char, next) : readUnquoted(state, char, next, delimiter);
  }
  if (state.field !== "" || state.fields.length > 0) endRecord(state);
  return state.records;
}

export const isBlankRecord = (record: CsvRecord): boolean => record.fields.every((field) => field.trim() === "");

function modalFieldCount(records: CsvRecord[]): number {
  const counts = new Map<number, number>();
  for (const record of records) {
    if (isBlankRecord(record)) continue;
    counts.set(record.fields.length, (counts.get(record.fields.length) ?? 0) + 1);
  }
  let best = 0;
  let bestFrequency = 0;
  for (const [fieldCount, frequency] of counts) {
    if (frequency > bestFrequency) {
      best = fieldCount;
      bestFrequency = frequency;
    }
  }
  return best;
}

/** The first candidate that splits most records into a multi-column table. */
export function detectDelimiter(text: string): CsvDelimiter | undefined {
  return DELIMITER_CANDIDATES.find(
    (candidate) => modalFieldCount(tokenizeCsv(text, candidate)) >= MIN_FIELDS_FOR_TABLE,
  );
}
