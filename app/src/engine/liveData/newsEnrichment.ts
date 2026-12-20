import { config } from "../../config";
import type { LiveNewsItem } from "../../contracts/liveData";
import { mockSourceLogoSrc } from "../../contracts/sourceLogos";
import type { MarketAsset } from "../assetDiscovery";

// Hosts that relay another publisher's story: their own favicon would
// misattribute it, so the publisher's domain is looked up by name instead.
const AGGREGATOR_HOSTS: ReadonlySet<string> = new Set(["finnhub.io", "news.google.com"]);
// Only the publisher names the gateway actually returns behind an aggregator
// link (checked against live market and equity news, 2026-11-20). A name
// missing here gets a monogram, never a guessed domain.
const PUBLISHER_DOMAINS: Readonly<Record<string, string>> = {
  Reuters: "reuters.com",
  CNBC: "cnbc.com",
  Yahoo: "finance.yahoo.com",
  Benzinga: "benzinga.com",
  SeekingAlpha: "seekingalpha.com",
};
const WWW_PREFIX = /^www\./;
// Sources also cite feeds by id ("coingecko:bitcoin"); only a web link has a publisher.
const WEB_LINK = /^https?:\/\//;
export const MAX_NEWS_TAGS = 3;
// Shorter symbols (V, M, MA, HD) are ordinary words or initials in a headline.
const MIN_MATCH_LENGTH = 3;
const LEADING_ARTICLE = /^the\s+/i;
const CORPORATE_SUFFIX = /(?:[,.]?\s+(?:(?:and|&)\s+)?(?:inc|incorporated|corporation|corp|co|company|holdings|group|platforms|wholesale)\.?|\.com)$/i;
const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;
const NOT_WORD_BEFORE = "(?<![\\p{L}\\p{N}])";
const NOT_WORD_AFTER = "(?![\\p{L}\\p{N}])";
// A single-word name ("Rain", "Stellar", "Target") is also an ordinary word, and
// Title Case headlines capitalise every word. Below this market cap it only
// counts when an asset word follows it. Big names ("Apple", "Bitcoin") are
// unambiguous in practice, so requiring a qualifier there would drop most real tags.
export const HOUSEHOLD_NAME_MARKET_CAP_USD = 100_000_000_000;
const ASSET_QUALIFIERS = "coin|token|crypto|price|shares?|stocks?|inc|corp|corporation|protocol|network|etf";
const POSSESSIVE = "(?:['’]s)?";
const WHITESPACE = /\s/;

export interface NewsSource {
  name: string;
  logoUrl?: string;
}

export interface NewsAssetTag {
  id: string;
  ticker: string;
  changePct: number;
  logoUrl?: string;
}

export interface EnrichedNewsItem {
  item: LiveNewsItem;
  headline: string;
  summary?: string;
  source?: NewsSource;
  tags: NewsAssetTag[];
}

function hostOf(url: string): string | undefined {
  return URL.canParse(url) ? new URL(url).hostname.replace(WWW_PREFIX, "") : undefined;
}

export function newsSourceOf(item: LiveNewsItem): NewsSource | undefined {
  const host = hostOf(item.url);
  const relayed = host === undefined || AGGREGATOR_HOSTS.has(host);
  const name = item.publisher ?? (relayed ? undefined : host);
  if (name === undefined) return undefined;
  const localLogo = mockSourceLogoSrc(name);
  if (localLogo !== undefined) return { name, logoUrl: localLogo };
  const domain = relayed ? (item.publisher === undefined ? undefined : PUBLISHER_DOMAINS[item.publisher]) : host;
  if (domain === undefined) return { name };
  // Through the gateway, so the visitor's browser never contacts the icon service.
  return { name, logoUrl: `${config.gateway.url}/favicon?domain=${encodeURIComponent(domain)}` };
}

/** A cited link's publisher icon, through the gateway. Behind a relay host the publisher is looked up by `name`, as for news items; mocked sources resolve to their local mark; unknown gets none. */
export function sourceIconUrl(ref: string, name: string): string | undefined {
  const mockLogo = mockSourceLogoSrc(name);
  if (mockLogo !== undefined) return mockLogo;
  if (!WEB_LINK.test(ref)) return undefined;
  const host = hostOf(ref);
  if (host === undefined || host === "") return undefined;
  const domain = AGGREGATOR_HOSTS.has(host) ? PUBLISHER_DOMAINS[name] : host;
  return domain === undefined ? undefined : `${config.gateway.url}/favicon?domain=${encodeURIComponent(domain)}`;
}

// Google News titles end in " - Publisher"; the source line already says it.
function headlineOf(item: LiveNewsItem): string {
  const suffix = item.publisher === undefined ? undefined : ` - ${item.publisher}`;
  return suffix !== undefined && item.headline.endsWith(suffix) ? item.headline.slice(0, -suffix.length) : item.headline;
}

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

// Some feeds send the headline again as the summary.
function summaryOf(item: LiveNewsItem, headline: string): string | undefined {
  if (item.summary === undefined) return undefined;
  return collapse(item.summary).startsWith(collapse(headline)) ? undefined : item.summary;
}

/** "Meta Platforms, Inc." → "Meta": the form a headline uses. */
export function headlineName(name: string): string {
  let current = name.replace(LEADING_ARTICLE, "");
  for (let next = current.replace(CORPORATE_SUFFIX, ""); next !== current; next = current.replace(CORPORATE_SUFFIX, "")) current = next;
  return current;
}

interface AssetMatcher {
  tag: NewsAssetTag;
  indexIn: (headline: string) => number;
}

const wholePhrase = (phrase: string, flags: string, qualifier = "") =>
  new RegExp(`${NOT_WORD_BEFORE}${phrase.replace(REGEX_SPECIALS, "\\$&")}${qualifier}${NOT_WORD_AFTER}`, flags);

function nameMatcher(asset: MarketAsset, name: string): RegExp | null {
  if (name.length < MIN_MATCH_LENGTH) return null;
  const standsAlone = WHITESPACE.test(name) || (asset.marketCap ?? 0) >= HOUSEHOLD_NAME_MARKET_CAP_USD;
  return standsAlone ? wholePhrase(name, "iu") : wholePhrase(name, "iu", `${POSSESSIVE}\\s+(?:${ASSET_QUALIFIERS})`);
}

function matcherOf(asset: MarketAsset): AssetMatcher | null {
  // No 24h change means no growth to show; a 0 would be invented.
  if (asset.delta24hPercent === undefined) return null;
  const name = headlineName(asset.name);
  const ticker = asset.symbol !== undefined && asset.symbol.length >= MIN_MATCH_LENGTH ? wholePhrase(asset.symbol, "u") : null;
  const named = nameMatcher(asset, name);
  if (ticker === null && named === null) return null;
  const tag: NewsAssetTag = {
    id: asset.id,
    ticker: asset.symbol ?? name,
    changePct: asset.delta24hPercent,
    ...(asset.logoUrl !== undefined ? { logoUrl: asset.logoUrl } : {}),
  };
  const indexIn = (headline: string) => {
    const byTicker = ticker?.exec(headline)?.index ?? -1;
    const nameHit = named?.exec(headline);
    // Names match any casing ("Nvidia" for NVIDIA) but must be capitalised
    // in the headline, so "near" or "rain" in running text is not a coin.
    const first = nameHit?.[0].charAt(0) ?? "";
    const byName = nameHit && first !== first.toLowerCase() ? nameHit.index : -1;
    if (byTicker === -1) return byName;
    return byName === -1 ? byTicker : Math.min(byTicker, byName);
  };
  return { tag, indexIn };
}

/**
 * Tags are the live assets a headline names (ticker or company/coin name),
 * in order of mention. Headline only: a summary mentions too many bystanders.
 */
export function enrichNews(items: LiveNewsItem[], assets: MarketAsset[]): EnrichedNewsItem[] {
  const matchers = assets.flatMap((asset) => matcherOf(asset) ?? []);
  return items.map((item) => {
    const headline = headlineOf(item);
    const summary = summaryOf(item, headline);
    const source = newsSourceOf(item);
    const tags = matchers
      .map((matcher) => ({ tag: matcher.tag, index: matcher.indexIn(headline) }))
      .filter((hit) => hit.index !== -1)
      .sort((a, b) => a.index - b.index)
      .slice(0, MAX_NEWS_TAGS)
      .map((hit) => hit.tag);
    return { item, headline, tags, ...(summary !== undefined ? { summary } : {}), ...(source !== undefined ? { source } : {}) };
  });
}
