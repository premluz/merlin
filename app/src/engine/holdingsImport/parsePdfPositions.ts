import { positionsFromRecords } from "./parseCsvPositions";
import { dropRepeatedHeaders, recordsFromItems } from "./pdfRecords";
import { extractPdfItems, type PdfFailure } from "./pdfText";
import type { HoldingsParseResult } from "./types";

const EXPORT_ADVICE = "Export your positions as CSV (or an IBKR Flex Query XML) and drop that instead.";

function failureReason(failure: PdfFailure): string {
  switch (failure.kind) {
    case "encrypted":
      return `This PDF is password-protected and cannot be read. ${EXPORT_ADVICE}`;
    case "corrupt":
      return `The PDF could not be opened (${failure.cause}). ${EXPORT_ADVICE}`;
    case "no-text":
      return `This PDF has no readable text; it looks like a scanned image. ${EXPORT_ADVICE}`;
  }
}

const noTableReason = (missing: string[]): string =>
  `This PDF has text but no positions table was found (missing ${missing.join(" and ")} column). PDF reading is best-effort. ${EXPORT_ADVICE}`;

/** Best-effort read of a broker statement PDF: text layer to table-like rows, then the CSV mapper. */
export async function parsePdfPositions(bytes: Uint8Array): Promise<HoldingsParseResult> {
  const extraction = await extractPdfItems(bytes);
  if (!extraction.ok) return { ok: false, reason: failureReason(extraction.failure) };
  const records = dropRepeatedHeaders(recordsFromItems(extraction.items));
  return positionsFromRecords(records, "pdf", { missingHeader: noTableReason, requireHeaderWidth: true });
}
