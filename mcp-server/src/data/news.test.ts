import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LiveNewsItemSchema, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { createCache } from "./cache.ts";
import { sourceStatuses } from "./config.ts";
import { GatewayError } from "./errors.ts";
import { normalizeRss, type NewsClient } from "./news.ts";
import { createDataHandler } from "./routes.ts";
import { parseRssItems } from "./rssParse.ts";
import { call } from "./testSupport.ts";

const fixture = (name: string) => readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8");
const wrap = (items: string) => `<rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;
const CONFIG = { finnhubApiKey: undefined, twelveDataApiKey: "k", secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" };

describe("rss parser on recorded feeds", () => {
  it.each([
    ["yahoo-rss-aapl.xml", 15],
    ["yahoo-rss-spy.xml", 12],
    ["coindesk-rss.xml", 25],
  ])("parses %s into %i valid news items", (name, count) => {
    const items = normalizeRss(fixture(name), name);
    expect(items).toHaveLength(count);
    items.forEach((item) => expect(LiveNewsItemSchema.safeParse(item).success).toBe(true));
    expect(new Set(items.map((i) => i.id)).size).toBe(count);
  });

  it("decodes CDATA on CoinDesk and entities on Yahoo", () => {
    const coindesk = normalizeRss(fixture("coindesk-rss.xml"));
    expect(coindesk[0]?.headline).not.toContain("CDATA");
    const spy = parseRssItems(fixture("yahoo-rss-spy.xml"), "y");
    expect(spy.some((i) => /&(amp|#\d+);/.test(`${i.title}${i.description ?? ""}`))).toBe(false);
  });
});

describe("rss parser edge cases", () => {
  it("handles CDATA, named and numeric entities, and missing optional fields", () => {
    const [item] = parseRssItems(
      wrap("<item><title><![CDATA[A & <b>B</b>]]></title><link>http://x/?a=1&amp;b=2</link><description>Tom &amp; Jerry &#8217;s &#x41; &bogus;</description></item>"),
      "t",
    );
    expect(item).toEqual({ title: "A & <b>B</b>", link: "http://x/?a=1&b=2", description: "Tom & Jerry ’s A &bogus;" });
  });

  it("drops an undated item instead of inventing a date", () => {
    expect(normalizeRss(wrap("<item><title>t</title><link>http://x</link></item>"))).toEqual([]);
  });

  it("derives a stable id from the link when guid is absent, and reads <source> as publisher", () => {
    const xml = wrap("<item><title>t</title><link>http://x</link><source>Wire</source><pubDate>Wed, 18 Nov 2026 03:04:29 +0000</pubDate></item>");
    const [a] = normalizeRss(xml);
    expect(a?.id).toBe(normalizeRss(xml)[0]?.id);
    expect(a).toMatchObject({ publisher: "Wire", publishedAt: "2026-11-18T03:04:29.000Z" });
  });

  it("returns [] for zero items", () => {
    expect(normalizeRss(wrap(""))).toEqual([]);
  });

  it.each([
    ["not xml at all"],
    ["<html><body>blocked</body></html>"],
    [wrap("<item><title>t</title><link>http://x</link>")],
    [wrap("<item><link>http://x</link></item>")],
  ])("rejects malformed input %#", (xml) => {
    expect(() => parseRssItems(xml, "t")).toThrow(GatewayError);
    expect(() => parseRssItems(xml, "t")).toThrow(expect.objectContaining({ code: "invalid-upstream-shape" }));
  });
});

describe("news route", () => {
  const items: LiveNewsItem[] = normalizeRss(fixture("yahoo-rss-aapl.xml"));
  const handlerFor = (news: NewsClient, cache = createCache(mkdtempSync(join(tmpdir(), "gw-")))) =>
    createDataHandler({
      client: { markets: async () => [], coin: async () => { throw new Error("unused"); }, history: async () => { throw new Error("unused"); } },
      news,
      cache,
      sources: sourceStatuses(CONFIG),
    });

  it("returns 200, upper-cases the symbol, and caches the repeat", async () => {
    const seen: string[] = [];
    const handler = handlerFor({ headlines: async (s) => (seen.push(s), items) });
    const first = await call(handler, "/data/news/aapl");
    const second = await call(handler, "/data/news/AAPL");
    expect(first.status).toBe(200);
    expect(first.json).toMatchObject({ source: "yahoo-rss", stale: false });
    expect(first.json.data).toHaveLength(15);
    expect(second.json.stale).toBe(false);
    expect(seen).toEqual(["AAPL"]);
  });

  it.each([["bad$sym"], ["WAYTOOLONGSYMBOL"], ["a%20b"]])("rejects %s with 400", async (sym) => {
    const r = await call(handlerFor({ headlines: async () => items }), `/data/news/${sym}`);
    expect(r.status).toBe(400);
    expect(r.json.error.code).toBe("bad-request");
  });

  it("returns 200 with [] for an empty feed", async () => {
    const r = await call(handlerFor({ headlines: async () => [] }), "/data/news/ZZZZ");
    expect(r.status).toBe(200);
    expect(r.json.data).toEqual([]);
  });

  it("serves stale on upstream failure once the TTL has lapsed, and 502s with nothing cached", async () => {
    let t = 0;
    const cache = createCache(mkdtempSync(join(tmpdir(), "gw-")), () => t);
    let fail = false;
    const handler = handlerFor({ headlines: async () => { if (fail) throw new GatewayError("upstream-unavailable", "down", "yahoo-rss"); return items; } }, cache);
    expect((await call(handler, "/data/news/SPY")).json.stale).toBe(false);
    t = 60 * 60_000;
    fail = true;
    const stale = await call(handler, "/data/news/SPY");
    expect(stale.status).toBe(200);
    expect(stale.json.stale).toBe(true);
    expect((await call(handler, "/data/news/QQQ")).status).toBe(502);
  });

  it("reports every source in /data/health", async () => {
    const r = await call(handlerFor({ headlines: async () => [] }), "/data/health");
    expect(r.json).toEqual({
      ok: true,
      hosted: false,
      sources: { coingecko: "ready", "yahoo-rss": "ready", finnhub: "unconfigured", twelvedata: "ready", "sec-edgar": "unconfigured", ollama: "ready", anthropic: "unconfigured", openai: "unconfigured" },
    });
  });
});
