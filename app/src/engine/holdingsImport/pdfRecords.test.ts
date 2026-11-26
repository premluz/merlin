import { describe, expect, it } from "vitest";
import { positionsFromRecords } from "./parseCsvPositions";
import { dropRepeatedHeaders, recordsFromItems, type PdfTextItem } from "./pdfRecords";

interface Layout {
  size: number;
  charWidth: number;
  spaceWidth: number;
}

// Lays a cell's words out as separate runs with a word space between them,
// the way pdf.js reports text set with individual word positioning.
function cell(layout: Layout, text: string, x: number, y: number, page = 1): PdfTextItem[] {
  let cursor = x;
  return text.split(" ").map((word) => {
    const width = word.length * layout.charWidth;
    const item: PdfTextItem = { text: word, x: cursor, y, width, height: layout.size, page };
    cursor += width + layout.spaceWidth;
    return item;
  });
}

const row = (layout: Layout, y: number, cells: readonly (readonly [string, number])[], page = 1): PdfTextItem[] =>
  cells.flatMap(([text, x]) => cell(layout, text, x, y, page));

const US: Layout = { size: 10, charWidth: 5.5, spaceWidth: 2.8 };
const US_COLUMNS = [40, 110, 270, 340, 440] as const;
const EURO: Layout = { size: 8, charWidth: 4.2, spaceWidth: 2.3 };
const EURO_COLUMNS = [30, 100, 230, 275, 320] as const;

const usRow = (y: number, values: readonly [string, string, string, string, string], page = 1) =>
  row(US, y, values.map((value, index) => [value, US_COLUMNS[index] ?? 0] as const), page);
const euroRow = (y: number, values: readonly [string, string, string, string, string], page = 1) =>
  row(EURO, y, values.map((value, index) => [value, EURO_COLUMNS[index] ?? 0] as const), page);

const US_HEADER = ["Symbol", "Description", "Quantity", "Average Cost", "Market Value"] as const;
const EURO_HEADER = ["ISIN", "Product", "Aantal", "Valuta", "Avg cost"] as const;

describe("recordsFromItems", () => {
  it("keeps a multi-word cell whole and splits adjacent numeric columns (wide US layout)", () => {
    const items = [
      ...usRow(700, US_HEADER),
      ...usRow(686, ["AAPL", "Apple Inc", "1,000", "$150.25", "$180,000.00"]),
      ...usRow(672, ["BRK.B", "Berkshire Hathaway B", "12", "$310.00", "$5,000.50"]),
    ];
    expect(recordsFromItems(items).map((record) => record.fields)).toEqual([
      [...US_HEADER],
      ["AAPL", "Apple Inc", "1,000", "$150.25", "$180,000.00"],
      ["BRK.B", "Berkshire Hathaway B", "12", "$310.00", "$5,000.50"],
    ]);
  });

  it("holds on a narrow layout with decimal commas and an ISIN column", () => {
    const items = [
      ...euroRow(700, EURO_HEADER),
      ...euroRow(690, ["IE00B4L5Y983", "iShares Core MSCI World", "12,5", "EUR", "78,41"]),
    ];
    const result = positionsFromRecords(recordsFromItems(items), "pdf");
    expect(result).toMatchObject({
      ok: true,
      format: "pdf",
      positions: [{ symbol: "IE00B4L5Y983", isin: "IE00B4L5Y983", name: "iShares Core MSCI World", quantity: 12.5, costBasis: 78.41, currency: "EUR" }],
    });
  });

  it("reads rows whose baselines jitter within a line and ignores row order in the input", () => {
    const items = [
      ...usRow(686, ["AAPL", "Apple Inc", "1,000", "$150.25", "$180,000.00"]),
      ...usRow(700, US_HEADER),
    ].map((item, index) => ({ ...item, y: item.y + (index % 2 === 0 ? 0.8 : -0.8) }));
    expect(recordsFromItems(items).map((record) => record.fields[0])).toEqual(["Symbol", "AAPL"]);
  });

  it("drops one-cell lines (titles, wrapped name tails, footers) and numbers lines across pages", () => {
    const items = [
      ...cell(US, "Account Statement", 40, 760),
      ...usRow(700, US_HEADER),
      ...usRow(686, ["AAPL", "Apple Inc", "1,000", "$150.25", "$180,000.00"]),
      ...cell(US, "Common Stock", 110, 676),
      ...cell(US, "Page 1 of 2", 280, 40),
      ...usRow(700, US_HEADER, 2),
      ...usRow(686, ["MSFT", "Microsoft Corp", "5", "$300.00", "$2,000.00"], 2),
    ];
    const records = recordsFromItems(items);
    expect(records.map((record) => record.line)).toEqual([2, 3, 6, 7]);
    const result = positionsFromRecords(dropRepeatedHeaders(records), "pdf", { requireHeaderWidth: true });
    expect(result).toMatchObject({ ok: true, skipped: [], positions: [{ symbol: "AAPL" }, { symbol: "MSFT" }] });
  });

  it("skips a row with a missing cell rather than shifting its columns", () => {
    const items = [
      ...usRow(700, US_HEADER),
      ...row(US, 686, [["AAPL", 40], ["Apple Inc", 110], ["$150.25", 340], ["$180,000.00", 440]]),
    ];
    const result = positionsFromRecords(recordsFromItems(items), "pdf", { requireHeaderWidth: true });
    expect(result).toMatchObject({ ok: true, positions: [], skipped: [{ line: 2, reason: expect.stringMatching(/4 columns, the header has 5/) }] });
  });

  it("keeps a repeated identical data row that is not a header", () => {
    const lot = ["VTI", "Vanguard Total Stock", "10", "$200.00", "$2,300.00"] as const;
    const items = [...usRow(700, US_HEADER), ...usRow(686, lot), ...usRow(672, lot, 2)];
    expect(dropRepeatedHeaders(recordsFromItems(items))).toHaveLength(3);
  });

  it("recognises a transaction history so it is not read as positions", () => {
    const columns = [40, 120, 200, 300] as const;
    const line = (y: number, values: readonly string[]) => row(US, y, values.map((v, i) => [v, columns[i] ?? 0] as const));
    const items = [...line(700, ["Date", "Action", "Symbol", "Quantity"]), ...line(686, ["01/02/2024", "Buy", "AAPL", "10"])];
    expect(positionsFromRecords(recordsFromItems(items), "pdf")).toEqual({ ok: false, reason: expect.stringMatching(/transaction history/) });
  });
});
