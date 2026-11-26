import { parseHoldingsFile } from "./parseHoldingsFile";
import { parsePdfPositions } from "./parsePdfPositions";
import type { HoldingsParseResult } from "./types";

const PDF_MARKER = "%PDF-";
// The PDF spec lets a reader accept the marker anywhere in the first 1024 bytes.
const PDF_MARKER_WINDOW = 1024;

const hasPdfMarker = (bytes: Uint8Array): boolean =>
  new TextDecoder("latin1").decode(bytes.subarray(0, PDF_MARKER_WINDOW)).includes(PDF_MARKER);

/** Reads a dropped broker file, entirely in the browser; content decides the format, not the name. */
export async function parseHoldingsBytes(fileName: string, bytes: Uint8Array): Promise<HoldingsParseResult> {
  if (hasPdfMarker(bytes)) return parsePdfPositions(bytes);
  // The default decoder strips a UTF-8 byte-order mark, as file.text() does.
  return parseHoldingsFile(fileName, new TextDecoder("utf-8").decode(bytes));
}
