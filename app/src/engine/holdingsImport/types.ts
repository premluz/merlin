import { z } from "zod";

// One open position read from a broker export. Parsed in the browser: the
// file itself never leaves the device, so nothing here is a wire contract.
export const ImportedPositionSchema = z.object({
  /** Ticker as the broker prints it, trimmed and upper-cased. */
  symbol: z.string().min(1),
  isin: z.string().optional(),
  name: z.string().optional(),
  quantity: z.number().finite(),
  /** Average cost per unit, in `currency`. */
  costBasis: z.number().finite().nonnegative().optional(),
  /** ISO 4217 code, upper-cased. */
  currency: z.string().length(3).optional(),
  assetClass: z.enum(["equity", "crypto"]).optional(),
});
export type ImportedPosition = z.infer<typeof ImportedPositionSchema>;

export const HOLDINGS_FILE_FORMATS = ["csv", "ibkr-flex-xml", "pdf"] as const;
export type HoldingsFileFormat = (typeof HOLDINGS_FILE_FORMATS)[number];

/** A source row that was read but could not become a position. */
export interface SkippedRow {
  /** 1-based line (CSV) or element index (XML) in the source file. */
  line: number;
  reason: string;
}

export type HoldingsParseResult =
  | { ok: true; format: HoldingsFileFormat; positions: ImportedPosition[]; skipped: SkippedRow[] }
  | { ok: false; reason: string };
