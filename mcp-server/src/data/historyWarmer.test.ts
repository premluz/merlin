import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createCache } from "./cache.ts";
import { EQUITY_SERIES_TTL_MS, seriesKey } from "./equityRoutes.ts";
import type { EquityEntry } from "./equityUniverse.ts";
import { createHistoryWarmer, RETRY_DELAY_MS } from "./historyWarmer.ts";
import { GatewayError } from "./errors.ts";
import type { TwelveDataClient } from "./twelveData.ts";
import { SeriesOkSchema, type DailySeries } from "./twelveDataSchemas.ts";

const UNIVERSE: EquityEntry[] = ["AAA", "BBB", "CCC"].map((symbol) => ({ id: `us-${symbol.toLowerCase()}`, symbol, cik: "1" }));
const series: DailySeries = { status: "ok", values: [{ datetime: "2026-11-18", close: "1" }] };

function setup(failOn?: string) {
  let clock = 1_000;
  const cache = createCache(mkdtempSync(join(tmpdir(), "gw-warm-")), () => clock);
  const fetched: string[] = [];
  const twelve: TwelveDataClient = {
    dailySeries: async (s) => {
      fetched.push(s);
      if (s === failOn) throw new GatewayError("upstream-unavailable", "boom", "twelvedata");
      return series;
    },
  };
  const warmer = createHistoryWarmer({ cache, twelve, universe: UNIVERSE, schedule: () => undefined });
  return { cache, fetched, warmer, advance: (ms: number) => { clock += ms; } };
}

describe("history warmer", () => {
  it("fetches missing entries in universe order, then skips them while fresh", async () => {
    const { fetched, warmer } = setup();
    await warmer.warm();
    await warmer.warm();
    expect(fetched).toEqual(["AAA", "BBB", "CCC"]);
  });

  it("refetches an entry once it is older than the TTL, and only that one", async () => {
    const { cache, fetched, warmer, advance } = setup();
    await cache.cached(seriesKey("BBB"), EQUITY_SERIES_TTL_MS, SeriesOkSchema, async () => series);
    advance(EQUITY_SERIES_TTL_MS - 1);
    await warmer.warm();
    expect(fetched).toEqual(["AAA", "CCC"]);
    advance(1);
    await warmer.warm();
    expect(fetched.slice(2)).toEqual(["BBB"]);
  });

  it("logs one failure with context and continues with the next ticker", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { cache, fetched, warmer } = setup("BBB");
    await warmer.warm();
    expect(fetched).toEqual(["AAA", "BBB", "CCC"]);
    expect(cache.peek(seriesKey("CCC"), SeriesOkSchema)).not.toBeNull();
    expect(errors.mock.calls.some((c) => String(c[0]).includes("history-warmer: BBB"))).toBe(true);
    errors.mockRestore();
  });

  it("start warms immediately and schedules a repeat every TTL", async () => {
    const scheduled: number[] = [];
    const { cache } = setup();
    const fetched: string[] = [];
    const twelve: TwelveDataClient = { dailySeries: async (s) => { fetched.push(s); return series; } };
    createHistoryWarmer({ cache, twelve, universe: UNIVERSE, schedule: (_run, ms) => { scheduled.push(ms); } }).start();
    await vi.waitFor(() => expect(fetched).toHaveLength(3));
    expect(scheduled).toEqual([EQUITY_SERIES_TTL_MS]);
  });

  it("retries only the failed tickers once after the delay, and does not chain further retries", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let clock = 1_000;
    const cache = createCache(mkdtempSync(join(tmpdir(), "gw-warm-")), () => clock);
    const fetched: string[] = [];
    let bbbFails = true;
    const twelve: TwelveDataClient = {
      dailySeries: async (s) => {
        fetched.push(s);
        if (s === "BBB" && bbbFails) throw new GatewayError("rate-limited", "429", "twelvedata");
        return series;
      },
    };
    const timers: { run: () => void; delayMs: number }[] = [];
    const warmer = createHistoryWarmer({ cache, twelve, universe: UNIVERSE, schedule: () => undefined, scheduleOnce: (run, delayMs) => { timers.push({ run, delayMs }); } });
    await warmer.warm();
    expect(timers.map((t) => t.delayMs)).toEqual([RETRY_DELAY_MS]);
    bbbFails = false;
    timers[0]?.run();
    await vi.waitFor(() => expect(fetched).toEqual(["AAA", "BBB", "CCC", "BBB"]));
    expect(cache.peek(seriesKey("BBB"), SeriesOkSchema)).not.toBeNull();
    expect(timers).toHaveLength(1);
    errors.mockRestore();
  });
});
