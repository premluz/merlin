import { parseCsvPositions } from "./parseCsvPositions";
import { parseIbkrFlex } from "./parseIbkrFlex";
import type { HoldingsFileFormat, HoldingsParseResult } from "./types";

const PDF_SIGNATURE = "%PDF";
const XML_SIGNATURES = ["<?xml", "<FlexQueryResponse"] as const;
const MARKUP_START = "<";
const XML_EXTENSION = /\.xml$/i;
// Reached only when text starts with "%PDF" but the bytes carry no "%PDF-"
// header (parseHoldingsBytes routes real PDFs to the PDF reader first).
const PDF_REASON = "This file looks like a PDF but has no valid PDF header, so it may be damaged. Export your positions as CSV, or as an IBKR Flex Query (XML), and drop that file instead.";

type Detection = { kind: "format"; format: HoldingsFileFormat } | { kind: "pdf" };

// Content decides; the extension only breaks the tie for markup that has no
// recognisable XML signature.
function detectFormat(fileName: string, text: string): Detection {
  // trimStart also drops a byte-order mark: ECMAScript counts U+FEFF as whitespace.
  const head = text.trimStart();
  if (head.startsWith(PDF_SIGNATURE)) return { kind: "pdf" };
  if (XML_SIGNATURES.some((signature) => head.startsWith(signature))) return { kind: "format", format: "ibkr-flex-xml" };
  if (head.startsWith(MARKUP_START) && XML_EXTENSION.test(fileName)) return { kind: "format", format: "ibkr-flex-xml" };
  return { kind: "format", format: "csv" };
}

/** Reads a broker export, entirely in the browser, into open positions. */
export function parseHoldingsFile(fileName: string, text: string): HoldingsParseResult {
  const detection = detectFormat(fileName, text);
  if (detection.kind === "pdf") return { ok: false, reason: PDF_REASON };
  return detection.format === "ibkr-flex-xml" ? parseIbkrFlex(text) : parseCsvPositions(text);
}
