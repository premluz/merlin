import { createHash } from "node:crypto";
import { LiveNewsItemSchema, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { GatewayError } from "./errors.ts";
import { fetchText } from "./httpJson.ts";
import type { RateLimiter } from "./rateLimit.ts";
import { parseRssItems, type RssItem } from "./rssParse.ts";

export const YAHOO_RSS_SOURCE = "yahoo-rss";
export const YAHOO_RSS_BASE_URL = "https://feeds.finance.yahoo.com/rss/2.0/headline";
export const YAHOO_RSS_MIN_INTERVAL_MS = 2_000;
export const NEWS_TTL_MS = 10 * 60_000;
export const SYMBOL_PATTERN = /^[A-Z0-9.-]{1,10}$/;
const GATEWAY_USER_AGENT = "Merlin-local-gateway/0.1";
const ID_HASH_LENGTH = 16;

export type NewsClient = { headlines(symbol: string): Promise<LiveNewsItem[]> };

export function normalizeSymbol(raw: string): string {
  const symbol = raw.toUpperCase();
  if (!SYMBOL_PATTERN.test(symbol)) {
    throw new GatewayError("bad-request", `Symbol must match ${SYMBOL_PATTERN.source} after upper-casing`);
  }
  return symbol;
}

function toNewsItem(item: RssItem): LiveNewsItem | null {
  const published = item.pubDate === undefined ? NaN : Date.parse(item.pubDate);
  // An undated headline cannot be placed on a timeline, and inventing a date would be fabricated data.
  if (Number.isNaN(published)) {
    console.error(`news: dropping item without a parseable pubDate ("${item.title.slice(0, 60)}")`);
    return null;
  }
  const id = item.guid ?? createHash("sha256").update(item.link).digest("hex").slice(0, ID_HASH_LENGTH);
  return LiveNewsItemSchema.parse({
    id,
    headline: item.title,
    url: item.link,
    publishedAt: new Date(published).toISOString(),
    ...(item.source !== undefined ? { publisher: item.source } : {}),
    ...(item.description !== undefined ? { summary: item.description } : {}),
  });
}

export function normalizeRss(xml: string, source: string = YAHOO_RSS_SOURCE): LiveNewsItem[] {
  return parseRssItems(xml, source).flatMap((item) => toNewsItem(item) ?? []);
}

export function createNewsClient(limiter: RateLimiter): NewsClient {
  return {
    async headlines(symbol) {
      await limiter.wait(YAHOO_RSS_SOURCE);
      const url = `${YAHOO_RSS_BASE_URL}?s=${encodeURIComponent(symbol)}&region=US&lang=en-US`;
      const headers = { accept: "application/rss+xml, application/xml", "user-agent": GATEWAY_USER_AGENT };
      return normalizeRss(await fetchText(url, YAHOO_RSS_SOURCE, headers));
    },
  };
}
