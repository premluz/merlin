import { describe, expect, it } from "vitest";
import retirementCsv from "../../../universe/fixtures/sample-portfolio.retirement.csv?raw";
import { parseHoldingsFile } from "./parseHoldingsFile";

// The import dialog offers this file as a download; it must import with no
// skipped rows, or the first thing a visitor tries fails.
describe("sample download file", () => {
  it("imports every row as a stock position", () => {
    const result = parseHoldingsFile("sample-retirement-account.csv", retirementCsv);
    if (!result.ok) throw new Error(`sample download did not parse: ${result.reason}`);
    expect(result.skipped).toEqual([]);
    expect(result.positions.map((position) => position.symbol)).toEqual(["V", "MA", "PG", "JNJ", "HD", "WMT"]);
    expect(result.positions.every((position) => position.assetClass === "equity")).toBe(true);
  });
});
