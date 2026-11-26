import { describe, expect, it } from "vitest";
import { detectDecimalSeparator, parseNumberCell, type DecimalSeparator } from "./parseNumber";

const valueOf = (raw: string, decimal: DecimalSeparator = ".") => parseNumberCell(raw, decimal);

describe("parseNumberCell", () => {
  it.each([
    ["$1,234.56", ".", 1234.56],
    ["+$11,945.20", ".", 11945.2],
    ["($200.00)", ".", -200],
    ["-$0.05", ".", -0.05],
    ["1.234,56", ",", 1234.56],
    ["142,35 EUR", ",", 142.35],
    ["EUR 1 234,5", ",", 1234.5],
    ["1 234,5", ",", 1234.5],
    ["1'234.50", ".", 1234.5],
    ["1,234,567", ".", 1234567],
    ["17.664000", ",", 17.664],
    ["€0,25", ",", 0.25],
  ] as const)("reads %s with decimal %s as %d", (raw, decimal, expected) => {
    expect(valueOf(raw, decimal)).toEqual({ kind: "number", value: expected });
  });

  it("resolves a lone three-digit group by the file's decimal separator", () => {
    expect(valueOf("41.000", ",")).toEqual({ kind: "number", value: 41000 });
    expect(valueOf("41.000", ".")).toEqual({ kind: "number", value: 41 });
    expect(valueOf("1,250", ".")).toEqual({ kind: "number", value: 1250 });
    expect(valueOf("1,250", ",")).toEqual({ kind: "number", value: 1.25 });
  });

  it("treats broker placeholders as empty", () => {
    for (const raw of ["", "  ", "--", "-", "N/A"]) expect(valueOf(raw)).toEqual({ kind: "empty" });
  });

  it("reports unreadable text instead of guessing", () => {
    for (const raw of ["abc", "12abc", "1.2.3,4,5", "--5", "1e5"]) expect(valueOf(raw)).toEqual({ kind: "invalid", raw });
  });
});

describe("detectDecimalSeparator", () => {
  it("votes comma for European cells", () => {
    expect(detectDecimalSeparator(["SAP", "12", "142,35 EUR", "1.234,5", "41.000"])).toBe(",");
  });

  it("votes point for US cells and ignores whole numbers and text", () => {
    expect(detectDecimalSeparator(["VTI", "40", "$250.10", "$10,004.00", "1,250"])).toBe(".");
  });

  it("defaults to point when nothing is decisive", () => {
    expect(detectDecimalSeparator(["12", "1,250"])).toBe(".");
  });
});
