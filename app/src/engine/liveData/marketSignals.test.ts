import { describe, expect, it } from "vitest";
import { demoFundamentals, demoMarketAssets } from "../demoMarketPulse";
import { detectMarketSignals } from "./marketSignals";

describe("detectMarketSignals", () => {
  it("surfaces deterministic anomaly signals from demo market assets", () => {
    const signals = detectMarketSignals(demoMarketAssets(), demoFundamentals());
    expect(signals.length).toBeGreaterThanOrEqual(2);
    expect(signals.length).toBeLessThanOrEqual(4);
    for (const signal of signals) {
      expect(signal.query.length).toBeGreaterThan(10);
      expect(signal.subject.length).toBeGreaterThan(0);
    }
  });

  it("returns empty when given no moving assets", () => {
    expect(detectMarketSignals([], [])).toEqual([]);
  });
});
