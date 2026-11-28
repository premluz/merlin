import { mergePositions, type PositionDraft, type RowOutcome } from "./mergePositions";
import { parseIbkrLedger } from "./parseIbkrLedger";
import { parseNumberCell } from "./parseNumber";
import type { HoldingsParseResult, ImportedPosition, SkippedRow } from "./types";
import { readXmlElements, type XmlAttributes } from "./xmlElements";

// Element and attribute names as IBKR emits them (Activity Flex Query,
// Open Positions section; checked against portfolio-performance/portfolio
// ibflex/testIBFlexStatementFile17.xml and csingley/ibflex).
const OPEN_POSITION = "OpenPosition";
const LEVEL_OF_DETAIL = "levelOfDetail";
const SUMMARY_DETAIL = "SUMMARY";
const LOT_DETAIL = "LOT";
// IBKR assetCategory codes (csingley/ibflex enums.AssetClass); every other
// code (OPT, FUT, CASH, BOND, ...) is skipped.
const SUPPORTED_CATEGORIES: Readonly<Record<string, NonNullable<ImportedPosition["assetClass"]>>> = {
  STK: "equity",
  CRYPTO: "crypto",
};
// Flex numbers are plain machine decimals ("21.122411161").
const FLEX_DECIMAL = ".";
const NO_POSITIONS_REASON =
  "This IBKR Flex report has no OpenPosition rows. Enable the Open Positions section in the Flex query and export again.";

const text = (attributes: XmlAttributes, name: string): string => (attributes.get(name) ?? "").trim();

function readOptional(attributes: XmlAttributes): Pick<ImportedPosition, "isin" | "name" | "currency" | "costBasis"> | string {
  const isin = text(attributes, "isin").toUpperCase();
  const name = text(attributes, "description");
  const currency = text(attributes, "currency").toUpperCase();
  const cost = parseNumberCell(text(attributes, "costBasisPrice"), FLEX_DECIMAL);
  if (cost.kind === "invalid") return `costBasisPrice "${cost.raw}" is not a number`;
  return {
    ...(isin !== "" ? { isin } : {}),
    ...(name !== "" ? { name } : {}),
    ...(currency !== "" ? { currency } : {}),
    ...(cost.kind === "number" ? { costBasis: cost.value } : {}),
  };
}

function readOpenPosition(attributes: XmlAttributes, line: number): RowOutcome {
  const skip = (reason: string): RowOutcome => ({ kind: "skipped", row: { line, reason } });
  const symbol = (text(attributes, "symbol") || text(attributes, "isin")).toUpperCase();
  if (symbol === "") return skip("OpenPosition has no symbol or isin");
  const category = text(attributes, "assetCategory");
  const assetClass = SUPPORTED_CATEGORIES[category];
  if (assetClass === undefined) return skip(`${symbol}: asset category "${category}" is not supported (stocks and crypto only)`);
  const quantity = parseNumberCell(text(attributes, "position"), FLEX_DECIMAL);
  if (quantity.kind !== "number") return skip(`${symbol}: position "${text(attributes, "position")}" is not a number`);
  if (quantity.value === 0) return skip(`${symbol}: position is zero`);
  const optional = readOptional(attributes);
  if (typeof optional === "string") return skip(`${symbol}: ${optional}`);
  const position: ImportedPosition = { symbol, assetClass, quantity: quantity.value, ...optional };
  return { kind: "position", draft: { line, position } };
}

export function parseIbkrFlex(xml: string): HoldingsParseResult {
  const elements = readXmlElements(xml, OPEN_POSITION);
  if (elements.length === 0) return { ok: false, reason: NO_POSITIONS_REASON };
  // A LOT row repeats part of its SUMMARY row; when both levels are present,
  // counting lots too would double every position.
  const hasSummary = elements.some((element) => element.ok && element.attributes.get(LEVEL_OF_DETAIL) === SUMMARY_DETAIL);
  const drafts: PositionDraft[] = [];
  const skipped: SkippedRow[] = [];
  for (const [index, element] of elements.entries()) {
    const line = index + 1;
    if (!element.ok) {
      skipped.push({ line, reason: `OpenPosition ${line} could not be read: ${element.reason}` });
      continue;
    }
    if (hasSummary && element.attributes.get(LEVEL_OF_DETAIL) === LOT_DETAIL) continue;
    const outcome = readOpenPosition(element.attributes, line);
    if (outcome.kind === "position") drafts.push(outcome.draft);
    else skipped.push(outcome.row);
  }
  const merged = mergePositions(drafts);
  const ledger = parseIbkrLedger(xml);
  return {
    ok: true,
    format: "ibkr-flex-xml",
    positions: merged.positions,
    skipped: [...skipped, ...merged.skipped, ...ledger.skipped],
    ...(ledger.transactions.length > 0 ? { transactions: ledger.transactions } : {}),
  };
}
