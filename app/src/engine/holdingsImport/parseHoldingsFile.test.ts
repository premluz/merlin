import { describe, expect, it } from "vitest";
import flexXml from "../../../test-fixtures/holdings/ibkr-flex-open-positions.xml?raw";
import schwab from "../../../test-fixtures/holdings/schwab-positions.csv?raw";
import { parseHoldingsFile } from "./parseHoldingsFile";

const formatOf = (fileName: string, text: string) => {
  const result = parseHoldingsFile(fileName, text);
  return result.ok ? result.format : result.reason;
};

describe("parseHoldingsFile", () => {
  it("detects the format from content, whatever the extension says", () => {
    expect(formatOf("positions.csv", flexXml)).toBe("ibkr-flex-xml");
    expect(formatOf("positions.xml", schwab)).toBe("csv");
    expect(formatOf("report.txt", `﻿<?xml version="1.0"?>\n${flexXml}`)).toBe("ibkr-flex-xml");
  });

  it("uses the extension only to break a tie for unsigned markup", () => {
    const markup = '<Report><OpenPosition assetCategory="STK" symbol="A" position="1"/></Report>';
    expect(formatOf("report.xml", markup)).toBe("ibkr-flex-xml");
    expect(formatOf("report.csv", markup)).toMatch(/not a table/);
  });

  it("refuses PDF-looking text that reached the text path, with a way forward", () => {
    expect(parseHoldingsFile("statement.pdf", "%PDF-1.7\n...")).toEqual({
      ok: false,
      reason: expect.stringMatching(/no valid PDF header.*Export your positions as CSV/),
    });
  });

  it("returns positions that already satisfy the contract", () => {
    const result = parseHoldingsFile("All-Accounts-Positions.csv", schwab);
    expect(result.ok && result.positions.map((position) => position.symbol)).toEqual(["VTI", "SCHD", "XLK"]);
  });
});
