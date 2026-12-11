import type { ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import type { LoadedEntity } from "./sceneCompiler.ts";
import { isNamedIn } from "./sceneGrounding.ts";
import { topMovers, type MarketData } from "./sceneMarket.ts";
import { verdictLines } from "./sceneVerdict.ts";

// Phase 28: the numbered sources a cited analysis may draw on, written from
// loaded data only. The analysis guard accepts a number only if it appears here.

export type FactSource = ThinkingStepSource;
export type Facts = { sources: FactSource[]; prompt: string; numbers: number[] };

const HEADLINES_PER_ENTITY = 4;
const MARKET_HEADLINES = 5;
export const NUMBER_PATTERN = /\d[\d,]*(?:\.\d+)?/g;
export const toNumber = (token: string): number => Number(token.replaceAll(",", ""));
// Statement lines arrive in units; the model copies what it sees, so it sees "$45.18B".
const compact = (value: number): string => {
  const abs = Math.abs(value);
  const [div, unit] = abs >= 1e12 ? [1e12, "T"] : abs >= 1e9 ? [1e9, "B"] : abs >= 1e6 ? [1e6, "M"] : [1, ""];
  return `${value < 0 ? "-" : ""}$${(abs / div).toFixed(2)}${unit}`;
};

export const numbersIn = (text: string): number[] => (text.match(NUMBER_PATTERN) ?? []).map(toNumber);

function assetLines(asset: TradableAsset): string[] {
  const p = asset.priceHeader;
  const lines = [
    `last price ${p.lastPrice}`,
    `change today ${p.changeAbs} (${p.changePct}%)`,
    `day range ${p.dayRange[0]} to ${p.dayRange[1]}`,
    ...asset.keyStatsTable.map((stat) => `${stat.label}: ${stat.value}`),
  ];
  if (asset.valuation) lines.push(`P/E ${asset.valuation.pe}${asset.valuation.sectorPe ? `, sector P/E ${asset.valuation.sectorPe}` : ""}`);
  const d = asset.analystConsensus?.distribution;
  if (d) lines.push(`analysts: ${d.bullish} bullish, ${d.neutral} neutral, ${d.bearish} bearish`);
  const latest = asset.financials?.years.at(-1);
  if (latest) lines.push(`fiscal ${latest.fiscalYear}: revenue ${compact(latest.revenue)}, net income ${compact(latest.netIncome)}`);
  const next = asset.nextEarnings;
  if (next) lines.push(`next earnings report ${next.date}${next.time ? `, ${next.time}` : ""}, EPS expected ${next.expectedEps}`);
  return lines;
}

export function analysisFacts(entities: readonly LoadedEntity[], market: MarketData | null): Facts {
  const sources: FactSource[] = [];
  const blocks: string[] = [];
  // Numbers come from names and bodies only, never the "[i]" index labels.
  const citable: string[] = [];
  const add = (source: FactSource, body: string) => {
    const heading = source.title ?? source.name;
    blocks.push(`[${sources.length}] ${heading}\n${body}`);
    citable.push(heading, body);
    sources.push(source);
  };
  const fromNews = (item: { headline: string; publisher?: string; url: string }): FactSource =>
    item.publisher ? { name: item.publisher, title: item.headline, ref: item.url } : { name: item.headline, ref: item.url };
  for (const { asset, source, news } of entities) {
    add({ name: `${asset.name} market data (${source})`, ref: `/data/asset/${asset.id}` }, assetLines(asset).join("\n"));
    news
      .filter((item) => isNamedIn(`${item.headline} ${item.summary ?? ""}`, asset))
      .slice(0, HEADLINES_PER_ENTITY)
      .forEach((item) => add(fromNews(item), item.summary ?? item.headline));
  }
  const sideBySide = verdictLines(entities.map((entity) => entity.asset));
  const [lead] = entities;
  // Cited as the assets it compares: the ref is the first asset's page, never a list that is not the source.
  if (sideBySide.length > 0 && lead !== undefined) add({ name: `Side by side: ${entities.map((e) => e.asset.name).join(" and ")}`, ref: `/data/asset/${lead.asset.id}` }, sideBySide.join("\n"));
  if (market !== null) {
    const movers = topMovers(market.movers);
    if (movers.length > 0) add({ name: "Biggest movers today", ref: "/data/assets" }, movers.map((m) => `${m.name}: ${m.changePct24h ?? 0}% at ${m.price}`).join("\n"));
    market.headlines.slice(0, MARKET_HEADLINES).forEach((item) => add(fromNews(item), item.summary ?? item.headline));
  }
  return { sources, prompt: blocks.join("\n\n"), numbers: numbersIn(citable.join("\n")) };
}
