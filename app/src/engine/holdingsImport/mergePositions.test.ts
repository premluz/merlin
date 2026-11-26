import { describe, expect, it } from "vitest";
import { mergePositions, type PositionDraft } from "./mergePositions";
import type { ImportedPosition } from "./types";

const draft = (line: number, position: ImportedPosition): PositionDraft => ({ line, position });

describe("mergePositions", () => {
  it("sums quantities and weights cost basis for the same symbol and currency", () => {
    const { positions, skipped } = mergePositions([
      draft(2, { symbol: "VTI", quantity: 30, costBasis: 220, currency: "USD" }),
      draft(3, { symbol: "VTI", quantity: 10, costBasis: 260, currency: "USD" }),
    ]);
    expect(positions).toEqual([{ symbol: "VTI", quantity: 40, costBasis: 230, currency: "USD" }]);
    expect(skipped).toEqual([]);
  });

  it("keeps the same symbol in different currencies apart", () => {
    const { positions } = mergePositions([
      draft(2, { symbol: "SAP", quantity: 1, currency: "EUR" }),
      draft(3, { symbol: "SAP", quantity: 2, currency: "USD" }),
    ]);
    expect(positions).toHaveLength(2);
  });

  it("drops the cost basis when a part has none rather than inventing one", () => {
    const { positions } = mergePositions([
      draft(2, { symbol: "VTI", quantity: 1, costBasis: 100 }),
      draft(3, { symbol: "VTI", quantity: 1 }),
    ]);
    expect(positions).toEqual([{ symbol: "VTI", quantity: 2 }]);
  });

  it("drops the cost basis when long and short parts are netted", () => {
    const { positions } = mergePositions([
      draft(2, { symbol: "XYZ", quantity: 5, costBasis: 10 }),
      draft(3, { symbol: "XYZ", quantity: -2, costBasis: 12 }),
    ]);
    expect(positions).toEqual([{ symbol: "XYZ", quantity: 3 }]);
  });

  it("skips rows that net to zero, naming the lines", () => {
    const { positions, skipped } = mergePositions([
      draft(4, { symbol: "XYZ", quantity: 5 }),
      draft(9, { symbol: "XYZ", quantity: -5 }),
    ]);
    expect(positions).toEqual([]);
    expect(skipped).toEqual([{ line: 4, reason: "XYZ rows (lines 4, 9) net to zero quantity" }]);
  });

  it("treats a floating-point residue of fractional lots as netted to zero", () => {
    const { positions, skipped } = mergePositions([
      draft(2, { symbol: "BTC", quantity: 0.1 }),
      draft(3, { symbol: "BTC", quantity: 0.2 }),
      draft(4, { symbol: "BTC", quantity: -0.3 }),
    ]);
    expect(positions).toEqual([]);
    expect(skipped).toEqual([{ line: 2, reason: "BTC rows (lines 2, 3, 4) net to zero quantity" }]);
  });

  it("skips a position the contract rejects, with the schema's reason", () => {
    const { positions, skipped } = mergePositions([draft(7, { symbol: "XYZ", quantity: 1, costBasis: -3 })]);
    expect(positions).toEqual([]);
    expect(skipped[0]?.line).toBe(7);
    expect(skipped[0]?.reason).toMatch(/^XYZ failed validation \(costBasis: /);
  });
});
