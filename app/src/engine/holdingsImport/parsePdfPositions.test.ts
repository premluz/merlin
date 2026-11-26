import { beforeAll, describe, expect, it } from "vitest";
import { parsePdfPositions } from "./parsePdfPositions";
import { PDFJS_WARMUP_TIMEOUT_MS, buildEncryptedTestPdf, buildTestPdf, type TestPdfText, warmPdfJs } from "./pdfTestSupport";

const COLUMNS = [40, 110, 280, 350, 450] as const;
const SIZE = 10;

const line = (y: number, values: readonly string[]): TestPdfText[] =>
  values.map((text, index) => ({ text, x: COLUMNS[index] ?? 0, y, size: SIZE }));

const HEADER = ["Symbol", "Description", "Quantity", "Average Cost", "Market Value"];

describe("parsePdfPositions through real pdf.js", () => {
  beforeAll(warmPdfJs, PDFJS_WARMUP_TIMEOUT_MS);

  it("reads positions across two pages with a repeated header and page furniture", async () => {
    const pdf = buildTestPdf([
      [
        { text: "Example Brokerage Statement", x: 40, y: 760, size: 14 },
        ...line(700, HEADER),
        ...line(686, ["AAPL", "Apple Inc", "1,000", "$150.25", "$180,000.00"]),
        ...line(672, ["BRK.B", "Berkshire Hathaway Inc", "12", "$310.00", "$5,000.50"]),
        { text: "Page 1 of 2", x: 280, y: 40, size: 8 },
      ],
      [...line(700, HEADER), ...line(686, ["MSFT", "Microsoft Corp", "5", "$300.00", "$2,000.00"])],
    ]);
    const result = await parsePdfPositions(pdf);
    expect(result).toMatchObject({ ok: true, format: "pdf", skipped: [] });
    expect(result.ok && result.positions).toEqual([
      { symbol: "AAPL", name: "Apple Inc", quantity: 1000, costBasis: 150.25 },
      { symbol: "BRK.B", name: "Berkshire Hathaway Inc", quantity: 12, costBasis: 310 },
      { symbol: "MSFT", name: "Microsoft Corp", quantity: 5, costBasis: 300 },
    ]);
  });

  it("reads a different layout: smaller type, decimal commas, ISIN", async () => {
    const columns = [30, 90, 240, 285, 330] as const;
    const at = (y: number, values: readonly string[]): TestPdfText[] =>
      values.map((text, index) => ({ text, x: columns[index] ?? 0, y, size: 7 }));
    const pdf = buildTestPdf([
      [...at(700, ["ISIN", "Product", "Aantal", "Valuta", "Avg cost"]), ...at(692, ["IE00B4L5Y983", "iShares Core MSCI World", "12,5", "EUR", "78,41"])],
    ]);
    const result = await parsePdfPositions(pdf);
    expect(result.ok && result.positions).toEqual([
      { symbol: "IE00B4L5Y983", isin: "IE00B4L5Y983", name: "iShares Core MSCI World", quantity: 12.5, costBasis: 78.41, currency: "EUR" },
    ]);
  });

  it("says plainly when there is text but no positions table", async () => {
    const pdf = buildTestPdf([[...line(700, ["Account", "Summary"]), ...line(686, ["Cash", "$1,000.00"])]]);
    expect(await parsePdfPositions(pdf)).toEqual({ ok: false, reason: expect.stringMatching(/no positions table.*best-effort.*CSV/) });
  });

  it("says a page without text is a scanned image", async () => {
    expect(await parsePdfPositions(buildTestPdf([[]]))).toEqual({ ok: false, reason: expect.stringMatching(/no readable text.*scanned/) });
  });

  it("refuses a password-protected PDF", async () => {
    expect(await parsePdfPositions(buildEncryptedTestPdf())).toEqual({ ok: false, reason: expect.stringMatching(/password-protected/) });
  });

  it("reports a corrupt PDF with the cause", async () => {
    const corrupt = new TextEncoder().encode("%PDF-1.4\nthis is not a pdf body");
    expect(await parsePdfPositions(corrupt)).toEqual({ ok: false, reason: expect.stringMatching(/could not be opened \(\w+Exception/) });
  });
});
