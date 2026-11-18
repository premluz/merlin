import type { Cache } from "./cache.ts";
import { cachedSeries, EQUITY_SERIES_TTL_MS } from "./equityRoutes.ts";
import type { EquityEntry } from "./equityUniverse.ts";
import type { TwelveDataClient } from "./twelveData.ts";

export type WarmerDeps = {
  cache: Cache;
  twelve: TwelveDataClient;
  universe: readonly EquityEntry[];
  // Injectable so tests drive the repeat without real timers.
  schedule?: (run: () => void, intervalMs: number) => void;
  // Injectable so tests fire the retry without real timers.
  scheduleOnce?: (run: () => void, delayMs: number) => void;
};

// A 429 clears within minutes; waiting the full TTL cycle would leave the
// ticker without history for 12h.
export const RETRY_DELAY_MS = 2 * 60 * 1000;

function unrefInterval(run: () => void, intervalMs: number): void {
  setInterval(run, intervalMs).unref();
}

function unrefTimeout(run: () => void, delayMs: number): void {
  setTimeout(run, delayMs).unref();
}

// Fills the Twelve Data history cache sequentially. The client's token bucket
// paces the calls, so the free 8-credit/min budget holds; a fresh entry costs
// nothing because it goes through the same cache.cached path as Entity Detail.
export function createHistoryWarmer(deps: WarmerDeps) {
  async function warmTickers(entries: readonly EquityEntry[]): Promise<EquityEntry[]> {
    const failed: EquityEntry[] = [];
    for (const entry of entries) {
      try {
        await cachedSeries(deps.cache, deps.twelve, entry.symbol);
      } catch (cause) {
        // A warmer must never take the gateway down; failures are retried once, then next cycle.
        console.error(`history-warmer: ${entry.symbol} skipped: ${cause instanceof Error ? cause.message : String(cause)}`);
        failed.push(entry);
      }
    }
    return failed;
  }

  async function warm(): Promise<void> {
    const failed = await warmTickers(deps.universe);
    if (failed.length === 0) return;
    (deps.scheduleOnce ?? unrefTimeout)(() => void warmTickers(failed), RETRY_DELAY_MS);
  }

  function start(): void {
    void warm();
    (deps.schedule ?? unrefInterval)(() => void warm(), EQUITY_SERIES_TTL_MS);
  }

  return { warm, start };
}
