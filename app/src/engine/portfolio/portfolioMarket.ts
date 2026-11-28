import type { EarningsEvent, LiveFundamentals } from "../../contracts/liveData";
import type { ValuedHolding } from "../liveData/liveHoldings";

// Public market facts the portfolio is read against. All of it comes from
// whole-universe lists; which rows matter is decided here, in the browser.
export interface PortfolioMarket {
  /** Upper-cased symbol to sector. */
  sectors: ReadonlyMap<string, string>;
  /** Upper-cased symbol to trailing dividend yield, in percent. */
  dividendYields: ReadonlyMap<string, number>;
  /** Next earnings reports of the held symbols, soonest first. */
  earnings: readonly EarningsEvent[];
}

export const EMPTY_MARKET: PortfolioMarket = { sectors: new Map(), dividendYields: new Map(), earnings: [] };

/** Joins the public lists to the holdings by matched asset id. A list that is missing leaves its part empty. */
export function marketFor(holdings: readonly ValuedHolding[], fundamentals: readonly LiveFundamentals[] | undefined, earnings: readonly EarningsEvent[] | undefined): PortfolioMarket {
  const byAssetId = new Map((fundamentals ?? []).map((row) => [row.id, row]));
  const sectors = new Map<string, string>();
  const dividendYields = new Map<string, number>();
  const heldIds = new Set<string>();
  for (const holding of holdings) {
    if (holding.match === null) continue;
    heldIds.add(holding.match.assetId);
    const row = byAssetId.get(holding.match.assetId);
    const symbol = holding.position.symbol.toUpperCase();
    if (row?.sector !== undefined) sectors.set(symbol, row.sector);
    if (row?.dividendYieldPct !== undefined) dividendYields.set(symbol, row.dividendYieldPct);
  }
  const held = (earnings ?? []).filter((event) => heldIds.has(event.id));
  return { sectors, dividendYields, earnings: [...held].sort((a, b) => a.date.localeCompare(b.date)) };
}
