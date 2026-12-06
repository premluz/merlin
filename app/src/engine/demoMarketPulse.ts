import { z } from "zod";
import marketNewsJson from "../../universe/marketNews.json";
import marketSummaryJson from "../../universe/marketSummary.json";
import fundamentalsJson from "../../universe/equityFundamentals.json";
import type { LiveFundamentals, LiveNewsItem } from "../contracts/liveData";
import { MarketSummarySchema, type MarketSummary } from "../contracts/marketSummary";
import { getMarketAssets, type MarketAsset } from "./assetDiscovery";
import { getMockFilledAssets } from "./assetDiscoveryMock";

// Demo-mode Market Pulse (2026-12-02): the same movers, headlines and sector
// panels the live page draws, fed from the universe instead of the gateway.
// Nothing here is market data: the page says so in its attribution line.

// Discover's own fill, so a mover or a headline tag opens a card you can browse.
const CARDS_PER_CATEGORY = 12;
// Headlines link to a news search for their own words: an aggregator host, so
// no favicon is fetched for an invented wire.
const NEWS_SEARCH_URL = "https://news.google.com/search?q=";
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

const DemoHeadlineSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  publisher: z.string().min(1),
  daysAgo: z.number().int().min(0),
  time: z.string().regex(TIME_PATTERN),
});
const DemoHeadlinesSchema = z.record(z.string(), DemoHeadlineSchema);
type DemoHeadline = z.infer<typeof DemoHeadlineSchema>;

const FundamentalsSchema = z.record(z.string(), z.object({ sector: z.string().min(1), pe: z.number(), avgVolume: z.number() }));

const headlines = DemoHeadlinesSchema.parse(marketNewsJson);
const fundamentals = FundamentalsSchema.parse(fundamentalsJson);

// The live page lists only what the gateway serves: crypto and equities.
const PULSE_CATEGORIES: ReadonlySet<string> = new Set(["crypto", "equity"]);

export function demoMarketAssets(): MarketAsset[] {
  return getMockFilledAssets(getMarketAssets(), CARDS_PER_CATEGORY).filter((asset) => PULSE_CATEGORIES.has(asset.category));
}

// Dated relative to `now`, like the surfaced cards' `daysAgo`, so the feed
// always reads as today's. An item timed later than now today is clamped to now.
function publishedAt(item: DemoHeadline, now: Date): string {
  const match = TIME_PATTERN.exec(item.time);
  if (match === null) throw new Error(`demoMarketPulse: bad time "${item.time}" on "${item.headline}"`);
  const date = new Date(now);
  date.setDate(date.getDate() - item.daysAgo);
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return new Date(Math.min(date.getTime(), now.getTime())).toISOString();
}

export function demoHeadlines(now: Date): LiveNewsItem[] {
  return Object.entries(headlines)
    .map(([id, item]) => ({
      id,
      headline: item.headline,
      url: `${NEWS_SEARCH_URL}${encodeURIComponent(item.headline)}`,
      publisher: item.publisher,
      publishedAt: publishedAt(item, now),
      summary: item.summary,
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function demoFundamentals(): LiveFundamentals[] {
  return Object.entries(fundamentals).map(([id, row]) => ({ id, sector: row.sector, pe: row.pe, avgVolume: row.avgVolume }));
}

const DemoSummarySchema = z.object({
  sentimentLine: z.string().min(1),
  topics: z.array(z.object({ headline: z.string().min(1), body: z.string().min(1), sourceIds: z.array(z.string().min(1)).min(1) })).min(1),
});
const summary = DemoSummarySchema.parse(marketSummaryJson);

/**
 * The demo's authored market summary (2026-12-03): written by hand from the
 * demo headlines above, and each topic cites the headlines it rests on by id.
 * It carries no `generatedBy`, so the page labels it as demo text, not model output.
 */
export function demoMarketSummary(now: Date): MarketSummary {
  const byId = new Map(demoHeadlines(now).map((item) => [item.id, item]));
  const topics = summary.topics.map((topic) => ({
    headline: topic.headline,
    body: topic.body,
    sources: topic.sourceIds.map((id) => {
      const item = byId.get(id);
      if (item === undefined) throw new Error(`demoMarketPulse: summary topic "${topic.headline}" cites unknown headline "${id}"`);
      return item.publisher ? { name: item.publisher, title: item.headline, ref: item.url } : { name: item.headline, ref: item.url };
    }),
  }));
  return MarketSummarySchema.parse({ sentimentLine: summary.sentimentLine, topics, asOf: now.toISOString() });
}
