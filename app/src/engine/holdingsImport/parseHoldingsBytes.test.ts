import { beforeAll, describe, expect, it } from "vitest";
import flexXml from "../../../test-fixtures/holdings/ibkr-flex-open-positions.xml?raw";
import schwab from "../../../test-fixtures/holdings/schwab-positions.csv?raw";
import { parseHoldingsBytes } from "./parseHoldingsBytes";
import { PDFJS_WARMUP_TIMEOUT_MS, buildTestPdf, warmPdfJs } from "./pdfTestSupport";

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
const formatOf = async (fileName: string, bytes: Uint8Array) => {
  const result = await parseHoldingsBytes(fileName, bytes);
  return result.ok ? result.format : result.reason;
};

describe("parseHoldingsBytes", () => {
  beforeAll(warmPdfJs, PDFJS_WARMUP_TIMEOUT_MS);

  it("routes by content: PDF bytes to the PDF reader whatever the name", async () => {
    const pdf = buildTestPdf([
      [
        { text: "Symbol", x: 40, y: 700, size: 10 },
        { text: "Quantity", x: 200, y: 700, size: 10 },
        { text: "VTI", x: 40, y: 686, size: 10 },
        { text: "10", x: 200, y: 686, size: 10 },
      ],
    ]);
    expect(await formatOf("statement.csv", pdf)).toBe("pdf");
  });

  it("routes CSV and XML bytes to the text parsers, stripping a byte-order mark", async () => {
    expect(await formatOf("positions.csv", encode(schwab))).toBe("csv");
    expect(await formatOf("positions.csv", encode(`﻿${schwab}`))).toBe("csv");
    expect(await formatOf("positions.xml", encode(flexXml))).toBe("ibkr-flex-xml");
  });

  it("reports a non-table text file through the text path", async () => {
    expect(await formatOf("notes.txt", encode("not a table at all"))).toMatch(/not a table/);
  });
});
