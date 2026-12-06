import { describe, expect, it } from "vitest";
import { LiveNewsItemSchema } from "../contracts/liveData";
import { demoFundamentals, demoHeadlines, demoMarketAssets, demoMarketSummary } from "./demoMarketPulse";

const NOW = new Date("2026-12-02T18:00:00");

describe("demo Market Pulse data", () => {
  it("lists only crypto and equities, as the live page does", () => {
    const categories = new Set(demoMarketAssets().map((asset) => asset.category));
    expect([...categories].sort()).toEqual(["crypto", "equity"]);
  });

  it("dates headlines relative to now, newest first, never in the future", () => {
    const items = demoHeadlines(NOW);
    for (const item of items) {
      expect(LiveNewsItemSchema.safeParse(item).success).toBe(true);
      expect(Date.parse(item.publishedAt)).toBeLessThanOrEqual(NOW.getTime());
    }
    const times = items.map((item) => item.publishedAt);
    expect(times).toEqual([...times].sort().reverse());
  });

  it("clamps a headline timed later today to now", () => {
    const morning = new Date("2026-12-02T08:00:00");
    const latest = demoHeadlines(morning)[0];
    expect(latest?.publishedAt).toBe(morning.toISOString());
  });

  it("gives every demo equity a sector", () => {
    const sectors = new Map(demoFundamentals().map((row) => [row.id, row.sector]));
    for (const asset of demoMarketAssets().filter((row) => row.category === "equity")) {
      expect(sectors.get(asset.id), asset.id).toBeDefined();
    }
  });

  it("preserves article titles alongside publisher names in demo summary sources", () => {
    const summary = demoMarketSummary(NOW);
    const sources = summary.topics.flatMap((topic) => topic.sources);
    expect(sources.length).toBeGreaterThan(0);
    expect(sources.some((source) => source.title !== undefined && source.title !== source.name)).toBe(true);
  });
});
