import { describe, expect, it } from "vitest";
import type { LiveNewsItem } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";
import { config } from "../../config";
import { enrichNews, headlineName, HOUSEHOLD_NAME_MARKET_CAP_USD, MAX_NEWS_TAGS, newsSourceOf, sourceIconUrl } from "./newsEnrichment";

function asset(id: string, name: string, symbol: string, delta24hPercent?: number, marketCap?: number): MarketAsset {
  return {
    id, name, symbol, type: "Stock", category: "equity", deltaRecent: 0, sparklinePoints: [],
    ...(delta24hPercent !== undefined ? { delta24hPercent } : {}),
    ...(marketCap !== undefined ? { marketCap } : {}),
  };
}

function news(headline: string, url: string, extra: Partial<LiveNewsItem> = {}): LiveNewsItem {
  return { id: headline, headline, url, publishedAt: "2026-11-20T06:00:00.000Z", ...extra };
}

// Names and symbols as the live gateway lists them (2026-11-20).
const BIG = HOUSEHOLD_NAME_MARKET_CAP_USD;
const ASSETS = [
  asset("bitcoin", "Bitcoin", "BTC", -2.6, 1.2e12),
  asset("ethereum", "Ethereum", "ETH", -3, 2e11),
  asset("solana", "Solana", "SOL", -2.9, 4e10),
  asset("near", "NEAR Protocol", "NEAR", -10.8),
  asset("rain", "Rain", "RAIN", -1, 2.6e9),
  asset("stellar", "Stellar", "XLM", -1, 4.5e9),
  asset("us-aapl", "Apple Inc.", "AAPL", -0.9, 5e12),
  asset("us-nvda", "NVIDIA Corporation", "NVDA", -3.3, 3.7e12),
  asset("us-meta", "Meta Platforms, Inc.", "META", -3.3, 1.5e12),
  asset("us-v", "Visa Inc.", "V", -3.1, 7e11),
  asset("us-ma", "Mastercard Incorporated", "MA", -2.6, BIG),
];
const tickersOf = (headline: string, assets = ASSETS) =>
  enrichNews([news(headline, "https://example.test/a")], assets)[0]?.tags.map((tag) => tag.ticker);

describe("headlineName", () => {
  it.each([
    ["Apple Inc.", "Apple"],
    ["Meta Platforms, Inc.", "Meta"],
    ["Amazon.com Inc", "Amazon"],
    ["JPMorgan Chase & Co.", "JPMorgan Chase"],
    ["Eli Lilly and Company", "Eli Lilly"],
    ["The Procter & Gamble Company", "Procter & Gamble"],
    ["The Home Depot, Inc.", "Home Depot"],
    ["Costco Wholesale Corp", "Costco"],
    ["NEAR Protocol", "NEAR Protocol"],
  ])("%s → %s", (name, expected) => expect(headlineName(name)).toBe(expected));
});

describe("newsSourceOf", () => {
  it("uses the article host when the feed names no publisher", () => {
    const source = newsSourceOf(news("h", "https://www.thestreet.com/crypto/a?.tsrc=rss"));
    expect(source?.name).toBe("thestreet.com");
    expect(source?.logoUrl).toBe(`${config.gateway.url}/favicon?domain=thestreet.com`);
  });

  it("resolves a known financial media publisher to its local source logo", () => {
    const source = newsSourceOf(news("h", "https://news.google.com/rss/articles/x", { publisher: "Reuters" }));
    expect(source).toEqual({ name: "Reuters", logoUrl: "/logos/sources/reuters.png" });
    expect(sourceIconUrl("https://news.google.com/rss/articles/x", "Bloomberg")).toBe("/logos/sources/bloomberg.png");
  });

  it("gives a fictional publisher behind an aggregator a name and no fake logo", () => {
    expect(newsSourceOf(news("h", "https://news.google.com/search?q=btc", { publisher: "LedgerWatch" }))).toEqual({
      name: "LedgerWatch",
    });
    expect(sourceIconUrl("ledgerwatch:btc", "LedgerWatch")).toBeUndefined();
  });

  it("gives an unknown publisher behind an aggregator a name and no logo", () => {
    expect(newsSourceOf(news("h", "https://finnhub.io/api/news?id=1", { publisher: "UnknownWire" }))).toEqual({ name: "UnknownWire" });
  });

  it("has no source for an aggregator link with no publisher", () => {
    expect(newsSourceOf(news("h", "https://finnhub.io/api/news?id=1"))).toBeUndefined();
  });
});

describe("enrichNews", () => {
  it("tags by ticker and by name, in order of mention", () => {
    expect(tickersOf("Institutions Holding ETH, SOL or Bitcoin Can Now Borrow")).toEqual(["ETH", "SOL", "BTC"]);
  });

  it("matches a company name whatever its listed casing and through a possessive", () => {
    expect(tickersOf("Micron CEO’s Nvidia message comes with warning as Apple’s outage spreads")).toEqual(["NVDA", "AAPL"]);
  });

  it("tags a name whose ticker is too short to match on its own", () => {
    expect(tickersOf("Hackers Leak Visa, Mastercard Customer Data")).toEqual(["V", "MA"]);
    expect(tickersOf("Plan V for the MA market")).toEqual([]);
  });

  it("ignores a name inside another word and a lower-case common word", () => {
    expect(tickersOf("Pineapple exports stay near record as metadata rules bite")).toEqual([]);
  });

  // Rain and Stellar are the shape of the live coin list's ordinary-word names.
  it("does not tag a small asset on a capitalised ordinary word in a Title Case headline", () => {
    expect(tickersOf("Stellar Earnings Lift Markets As Rain Delays Ease")).toEqual([]);
    expect(tickersOf("Rain Delays Hit Retailers")).toEqual([]);
  });

  it("tags a small asset's single-word name beside an asset word, or by its ticker", () => {
    expect(tickersOf("Rain Token Jumps After Listing")).toEqual(["RAIN"]);
    expect(tickersOf("Stellar’s price slips")).toEqual(["XLM"]);
    expect(tickersOf("Stellar (XLM) Slips")).toEqual(["XLM"]);
  });

  it("keeps a multi-word name and a household single-word name on their own", () => {
    expect(tickersOf("NEAR Protocol Rallies")).toEqual(["NEAR"]);
    expect(tickersOf("Apple Is Building an AI Agent")).toEqual(["AAPL"]);
  });

  it("skips an asset with no 24h change and caps the tags", () => {
    expect(tickersOf("Bitcoin slides", [asset("bitcoin", "Bitcoin", "BTC")])).toEqual([]);
    expect(tickersOf("BTC, ETH, SOL, NEAR and AAPL all fall")).toHaveLength(MAX_NEWS_TAGS);
  });

  it("drops the publisher suffix and a summary that repeats the headline", () => {
    const [row] = enrichNews(
      [news("Oil prices gain - Reuters", "https://news.google.com/x", { publisher: "Reuters", summary: "Oil prices gain  Reuters" })],
      ASSETS,
    );
    expect(row?.headline).toBe("Oil prices gain");
    expect(row?.summary).toBeUndefined();
  });

  it("keeps a real summary", () => {
    const [row] = enrichNews([news("Oil prices gain", "https://www.cnbc.com/x", { summary: "Brent rose 2%." })], ASSETS);
    expect(row?.summary).toBe("Brent rose 2%.");
  });
});
