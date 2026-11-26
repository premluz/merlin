// Layout: https://github.com/portfolio-performance/portfolio/blob/master/name.abuchen.portfolio.tests/src/name/abuchen/portfolio/datatransfer/ibflex/testIBFlexStatementFile17.xml
// (OpenPosition attributes, SUMMARY level); LOT level and the CRYPTO code: https://github.com/csingley/ibflex
import { describe, expect, it } from "vitest";
import flexXml from "../../../test-fixtures/holdings/ibkr-flex-open-positions.xml?raw";
import { parseIbkrFlex } from "./parseIbkrFlex";

const AMC_SUMMARY_COST_MONEY = 654.794746;
const AMC_SECOND_ACCOUNT_COST_MONEY = 90;
const AMC_TOTAL_QUANTITY = 40;

describe("parseIbkrFlex", () => {
  it("reads SUMMARY open positions, ignores their LOT rows, and merges accounts", () => {
    const result = parseIbkrFlex(flexXml);
    if (!result.ok) throw new Error(result.reason);
    expect(result.format).toBe("ibkr-flex-xml");
    const [amc, ...rest] = result.positions;
    expect(amc?.quantity).toBe(AMC_TOTAL_QUANTITY);
    expect(amc?.costBasis).toBeCloseTo((AMC_SUMMARY_COST_MONEY + AMC_SECOND_ACCOUNT_COST_MONEY) / AMC_TOTAL_QUANTITY, 9);
    expect(rest).toEqual([
      {
        symbol: "BRK B", isin: "US0846707026", name: 'BERKSHIRE HATHAWAY INC-CL B & "CO"',
        quantity: 5, costBasis: 400, currency: "USD", assetClass: "equity",
      },
      { symbol: "BTC", name: "BITCOIN", quantity: 0.125, costBasis: 60000, currency: "USD", assetClass: "crypto" },
    ]);
    expect(result.skipped).toEqual([
      { line: 5, reason: 'AMC   261218C00010000: asset category "OPT" is not supported (stocks and crypto only)' },
    ]);
  });

  it("aggregates LOT rows when the query was run without a SUMMARY level", () => {
    const xml = `<FlexQueryResponse><OpenPosition assetCategory="STK" symbol="X" position="2" costBasisPrice="10" levelOfDetail="LOT"/>
      <OpenPosition assetCategory="STK" symbol="X" position="6" costBasisPrice="20" levelOfDetail="LOT"/></FlexQueryResponse>`;
    const result = parseIbkrFlex(xml);
    expect(result.ok && result.positions).toEqual([{ symbol: "X", quantity: 8, costBasis: 17.5, assetClass: "equity" }]);
  });

  it("uses the ISIN as symbol when the symbol is empty, and skips unreadable rows with reasons", () => {
    const xml = `<FlexQueryResponse>
      <OpenPosition assetCategory="STK" symbol="" isin="ie00b4l5y983" position="3"/>
      <OpenPosition assetCategory="STK" symbol="Y" position="abc"/>
      <OpenPosition assetCategory="STK" symbol="Z" position="0"/>
      <OpenPosition assetCategory="STK" symbol="W" position="1" costBasisPrice="n.a."/>
      <OpenPosition assetCategory="STK" symbol="V" description="AT&T" position="1"/>
      <OpenPosition assetCategory="STK" symbol="" isin="" position="1"/></FlexQueryResponse>`;
    const result = parseIbkrFlex(xml);
    if (!result.ok) throw new Error(result.reason);
    expect(result.positions).toEqual([{ symbol: "IE00B4L5Y983", isin: "IE00B4L5Y983", quantity: 3, assetClass: "equity" }]);
    expect(result.skipped).toEqual([
      { line: 2, reason: 'Y: position "abc" is not a number' },
      { line: 3, reason: "Z: position is zero" },
      { line: 4, reason: 'W: costBasisPrice "n.a." is not a number' },
      { line: 5, reason: 'OpenPosition 5 could not be read: attribute description: unescaped "&" in "AT&T"' },
      { line: 6, reason: "OpenPosition has no symbol or isin" },
    ]);
  });

  it("explains how to fix a Flex report that has no open positions section", () => {
    expect(parseIbkrFlex("<FlexQueryResponse><FlexStatements/></FlexQueryResponse>")).toEqual({
      ok: false,
      reason: expect.stringMatching(/Enable the Open Positions section/),
    });
  });
});
