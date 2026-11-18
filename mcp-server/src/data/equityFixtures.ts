import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { z } from "zod";
import { CompanyFactsSchema } from "./edgarSchemas.ts";
import { equityBySymbol } from "./equityUniverse.ts";
import { GatewayError } from "./errors.ts";
import type { FinnhubClient } from "./finnhub.ts";
import {
  CalendarSchema,
  CompanyNewsSchema,
  EarningsSchema,
  MetricSchema,
  PeersSchema,
  ProfileSchema,
  QuoteSchema,
  RecommendationsSchema,
} from "./finnhubSchemas.ts";
import { annualFinancials, quarterlyRevenue } from "./normalizeEdgar.ts";
import type { EquityInputs } from "./normalizeEquity.ts";
import type { TwelveDataClient } from "./twelveData.ts";
import { SeriesOkSchema } from "./twelveDataSchemas.ts";

// Test-only: loads the recorded real payloads for the two fixture tickers.
const read = <S extends z.ZodType>(name: string, schema: S): z.infer<S> =>
  schema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8")));

export type FixtureSymbol = "AAPL" | "JPM";

export function equityInputs(symbol: FixtureSymbol, withEdgar = true): EquityInputs {
  const s = symbol.toLowerCase();
  const entry = equityBySymbol(symbol);
  if (entry === undefined) throw new Error(`${symbol} missing from universe`);
  const facts = read(`edgar-companyfacts-${s}.json`, CompanyFactsSchema);
  return {
    entry,
    quote: read(`finnhub-quote-${s}.json`, QuoteSchema),
    profile: read(`finnhub-profile-${s}.json`, ProfileSchema),
    metric: read(`finnhub-metric-${s}.json`, MetricSchema),
    recommendation: read(`finnhub-recommendation-${s}.json`, RecommendationsSchema),
    earnings: read(`finnhub-earnings-${s}.json`, EarningsSchema),
    calendar: read(`finnhub-calendar-${s}.json`, CalendarSchema),
    bars: read(`twelvedata-${s}.json`, SeriesOkSchema).values,
    peers: read(`finnhub-peers-${s}.json`, PeersSchema),
    ...(withEdgar ? { quarters: quarterlyRevenue(facts), financials: annualFinancials(facts) } : {}),
  };
}

const rejectUnknown = (symbol: string): never => {
  throw new GatewayError("not-found", `no fixture for ${symbol}`, "finnhub");
};
const fixtureSymbol = (symbol: string): FixtureSymbol => (symbol === "AAPL" || symbol === "JPM" ? symbol : rejectUnknown(symbol));

export function fakeFinnhub(overrides: Partial<FinnhubClient> = {}): FinnhubClient {
  const input = (symbol: string) => equityInputs(fixtureSymbol(symbol));
  return {
    quote: async (s) => input(s).quote,
    profile: async (s) => input(s).profile,
    metric: async (s) => input(s).metric,
    recommendation: async (s) => input(s).recommendation,
    earnings: async (s) => input(s).earnings,
    calendarNext: async (s) => input(s).calendar,
    companyNews: async (s) => read(`finnhub-news-${fixtureSymbol(s).toLowerCase()}.json`, CompanyNewsSchema),
    peers: async (s) => input(s).peers,
    marketNews: async () => read("finnhub-market-news-general.json", CompanyNewsSchema),
    ...overrides,
  };
}

export const fakeTwelveData = (): TwelveDataClient => ({
  dailySeries: async (s) => read(`twelvedata-${fixtureSymbol(s).toLowerCase()}.json`, SeriesOkSchema),
});
