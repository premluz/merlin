import { formatAssetPrice } from "../formatAssetPrice";
import { fetchHoldingPrices, valueHoldings, type ValuedHolding } from "../liveData/liveHoldings";
import { fetchEarningsCalendar, fetchFxRates, fetchLiveFundamentals } from "../liveData/liveDataClient";
import type { ResolvedScene } from "../resolver/types";
import { useImportedHoldingsStore } from "../stores/importedHoldingsStore";
import { formatSignedMoney, formatSignedPercent } from "./liveHoldingsTable";
import { computePortfolioFigures, type PortfolioAccountView, type PortfolioFigures } from "./portfolioFigures";
import { marketFor, type PortfolioMarket } from "./portfolioMarket";
import { answerPortfolioQuestion, isPortfolioQuestion } from "./portfolioQuestion";
import { buildPortfolioScene, type SceneOpening } from "./portfolioScene";

// Answers a portfolio question from the holdings imported in this browser.
// Privacy invariant, same as the Portfolio page: only the public price,
// fundamentals, earnings-calendar and exchange-rate lists are requested. No symbol, quantity, cost or question
// reaches the gateway or a model; every figure and sentence is computed here.
const SCENE_ID = "own-portfolio-review";
const MONTH_LENGTH = "YYYY-MM".length;
const PERCENT = 100;
const WEIGHT_DIGITS = 1;

function largest(holdings: readonly ValuedHolding[]): ValuedHolding | undefined {
  return holdings.filter((holding) => holding.marketValue !== null).sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0))[0];
}

function summaryText(figures: PortfolioFigures, holdings: readonly ValuedHolding[], accountCount: number): string {
  const sentences = [`Your portfolio is worth ${formatAssetPrice(figures.totalValue)} across ${figures.pricedCount} priced holdings in ${accountCount} ${accountCount === 1 ? "account" : "accounts"}.`];
  const top = largest(holdings);
  if (top !== undefined && figures.totalValue > 0) {
    const weight = (((top.marketValue ?? 0) / figures.totalValue) * PERCENT).toFixed(WEIGHT_DIGITS);
    sentences.push(`${top.position.symbol} is the largest position at ${weight}%.`);
  }
  if (figures.dayChange !== null && figures.dayChangePct !== null) {
    sentences.push(`Over the last 24 hours it moved ${formatSignedMoney(figures.dayChange)} (${formatSignedPercent(figures.dayChangePct)}).`);
  }
  const { ledger } = figures;
  if (ledger !== null) {
    sentences.push(`In ${ledger.accountLabels.join(" and ")}, ${formatAssetPrice(ledger.netDeposits)} was paid in and the market has added ${formatSignedMoney(ledger.marketGain)}.`);
  }
  return sentences.join(" ");
}

function caveat(figures: PortfolioFigures): string | undefined {
  const notes: string[] = [];
  if (figures.unpricedCount > 0) notes.push(`${figures.unpricedCount} ${figures.unpricedCount === 1 ? "position has" : "positions have"} no live price and are left out of every total.`);
  if (figures.ledger === null) notes.push("No imported file carries a complete trade and cash history, so deposits, realised gain and income cannot be shown.");
  return notes.length === 0 ? undefined : notes.join(" ");
}

// Each step is something this function actually did; durations only pace the trail.
function opening(figures: PortfolioFigures, holdings: readonly ValuedHolding[], accountCount: number): SceneOpening {
  const total = figures.pricedCount + figures.unpricedCount;
  const coverage = total === 0 ? 0 : figures.pricedCount / total;
  const note = caveat(figures);
  return {
    id: SCENE_ID,
    title: "Your Portfolio",
    thinking: [
      { id: "plan", kind: "plan", label: "Answering from the holdings imported in this browser", detail: "Nothing about your positions leaves this device.", durationMs: 700 },
      { id: "retrieve", kind: "retrieve", label: `Reading ${total} positions from ${accountCount} imported ${accountCount === 1 ? "account" : "accounts"}`, durationMs: 900 },
      { id: "search", kind: "search", label: "Pulling the public live price lists for stocks and crypto", durationMs: 1200 },
      { id: "correlate", kind: "correlate", label: "Replaying trades against reported positions to see which ledgers are complete", durationMs: 1300 },
      { id: "synthesize", kind: "synthesize", label: "Valuing each holding and separating deposits from market gain", confidence: coverage, durationMs: 1400 },
      { id: "verify", kind: "verify", label: `Priced ${figures.pricedCount} of ${total} positions`, confidence: coverage, durationMs: 800 },
    ],
    summary: {
      recommendation: summaryText(figures, holdings, accountCount),
      // Not a judgement: the share of positions that could be priced.
      confidence: coverage,
      confidenceLabel: "Share of positions priced",
      sourceRefs: [],
      ...(note === undefined ? {} : { caveat: note }),
    },
  };
}

/** The imported holdings valued at live prices, with the public lists they are read against. */
export interface OwnPortfolio {
  accountCount: number;
  holdings: ValuedHolding[];
  market: PortfolioMarket;
  figures: PortfolioFigures;
  /** ISO time the prices are from. */
  asOf: string;
}

/** Null when there is nothing imported or prices cannot be had; the caller then answers as it would have anyway. */
export async function loadOwnPortfolio(): Promise<OwnPortfolio | null> {
  const { accounts } = useImportedHoldingsStore.getState();
  if (accounts.length === 0) return null;
  const signal = new AbortController().signal;
  const [prices, fundamentals, fx, earnings] = await Promise.all([fetchHoldingPrices(signal), fetchLiveFundamentals(signal), fetchFxRates(signal), fetchEarningsCalendar(signal)]);
  if (prices === null || prices.status !== "ready") {
    console.error(`ownPortfolioResolver: live prices unavailable (${prices?.status ?? "aborted"}); not answering from imported holdings`);
    return null;
  }
  const views: PortfolioAccountView[] = accounts.map((account) => ({
    label: account.label,
    positions: account.positions,
    holdings: valueHoldings(account.positions, prices.data, fx?.status === "ready" ? fx.data : undefined),
    ...(account.transactions === undefined ? {} : { transactions: account.transactions }),
  }));
  const holdings = views.flatMap((view) => view.holdings);
  const market = marketFor(holdings, fundamentals?.status === "ready" ? fundamentals.data : undefined, earnings?.status === "ready" ? earnings.data : undefined);
  return { accountCount: accounts.length, holdings, market, figures: computePortfolioFigures(views, prices.asOf.slice(0, MONTH_LENGTH)), asOf: prices.asOf };
}

export async function resolveOwnPortfolio(): Promise<ResolvedScene | null> {
  const own = await loadOwnPortfolio();
  if (own === null) return null;
  const { holdings, figures, market, asOf, accountCount } = own;
  const scene = buildPortfolioScene({ holdings, figures, market, linkAssets: true, asOf }, opening(figures, holdings, accountCount));
  return { scene, mount: "artifact" };
}

/** A what-if, a risk question or a what-moved-it question about the holdings, answered here. Null when it is none of those, names nothing held, or the portfolio cannot be loaded. */
export async function resolveOwnQuestion(query: string): Promise<ResolvedScene | null> {
  if (!isPortfolioQuestion(query)) return null;
  const own = await loadOwnPortfolio();
  if (own === null) return null;
  const scene = answerPortfolioQuestion(query, own.holdings, own.market.sectors, true);
  return scene === null ? null : { scene, mount: "artifact" };
}
