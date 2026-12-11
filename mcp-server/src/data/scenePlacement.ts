import type { PlacedBlock } from "./sceneAssembly.ts";
import { BLOCK_TITLE, blockTitle, bound, compareTrend, compileBlock, newsTable, type BlockResult, type LoadedEntity } from "./sceneCompiler.ts";
import { MARKET_TARGET } from "./sceneEntities.ts";
import { ungroundedIds } from "./sceneGrounding.ts";
import { moversCards, type MarketData } from "./sceneMarket.ts";
import type { PlanBlock, ScenePlan } from "./scenePlan.ts";
import { comparisonTable, watchTable } from "./sceneVerdict.ts";

// Phase 27/28: plan blocks -> placed panels, in plan order. Per-entity blocks
// compile from their own asset; compare-trend merges into one chart; market
// and analysis blocks draw on data loaded for the whole scene.

/** A loaded entity, or the reason it can't be shown. */
export type EntitySlot = LoadedEntity | string;
export type PlacementInput = {
  plan: ScenePlan;
  entities: ReadonlyMap<string, EntitySlot>;
  market: MarketData | null;
  analysis: BlockResult | null;
  modelName: string;
};

/** Replaces each asset the question doesn't name (when it names any) with a skip reason. */
export function groundEntities(query: string, loaded: ReadonlyMap<string, EntitySlot>): Map<string, EntitySlot> {
  const assets = [...loaded.values()].flatMap((slot) => (typeof slot === "string" ? [] : [slot.asset]));
  const ungrounded = ungroundedIds(query, assets);
  return new Map([...loaded].map(([id, slot]) => [id, typeof slot !== "string" && ungrounded.has(id) ? `${slot.asset.name} (not named in the question)` : slot]));
}

const loadedOf = (slot: EntitySlot | undefined): LoadedEntity | null => (slot === undefined || typeof slot === "string" ? null : slot);

function marketBlock(block: PlanBlock, nodeId: string, market: MarketData | null): BlockResult {
  if (market === null) return { ok: false, reason: "market data unavailable" };
  if (block.kind === "market-headlines") {
    return market.headlines.length === 0 ? { ok: false, reason: "no market headlines" } : { ok: true, block: bound(nodeId, "news-feed", newsTable(market.headlines)) };
  }
  const cards = moversCards(market.movers);
  return cards === null ? { ok: false, reason: "no movers reported" } : { ok: true, block: bound(nodeId, "asset-card-grid", cards) };
}

export function placeBlocks(input: PlacementInput): { placed: PlacedBlock[]; skipped: string[] } {
  const { plan, entities, market, analysis, modelName } = input;
  const placed: PlacedBlock[] = [];
  const skipped = new Set<string>();
  const done = new Set<string>();
  const marketSource = market?.sources.join(", ") ?? "";
  const place = (result: BlockResult, title: string, source: string) => {
    if (result.ok) placed.push({ title, source, compiled: result.block });
    else skipped.add(`${title} (${result.reason})`);
  };

  plan.blocks.forEach((block, index) => {
    const nodeId = `block-${index}`;
    const subject = loadedOf(entities.get(block.entity));
    if (block.kind === "market-movers" || block.kind === "market-headlines") {
      place(marketBlock(block, nodeId, market), blockTitle(block.kind, null), marketSource);
    } else if (block.kind === "analysis") {
      if (done.has("analysis") || analysis === null) return;
      done.add("analysis");
      place(analysis, blockTitle("analysis", block.entity === MARKET_TARGET ? null : (subject?.asset ?? null)), modelName);
    } else if (block.kind === "compare-trend") {
      if (done.has("compare-trend")) return;
      done.add("compare-trend");
      const compared = plan.blocks.filter((b) => b.kind === "compare-trend").flatMap((b) => loadedOf(entities.get(b.entity)) ?? []);
      const unique = [...new Map(compared.map((e) => [e.asset.id, e])).values()];
      place(compareTrend(nodeId, unique), `${unique.map((e) => e.asset.name).join(" vs ")} · Price moves compared`, unique.map((e) => e.source).join(", "));
    } else if (block.kind === "compare-table" || block.kind === "watch") {
      if (done.has(block.kind)) return;
      done.add(block.kind);
      // Both read every asset the answer shows, whichever entity the block was planned under.
      const shown = [...entities.values()].flatMap((slot) => loadedOf(slot) ?? []);
      // One asset left after a failed load, or no scheduled report, is not a gap worth reporting: the panel is simply not there.
      if (block.kind === "compare-table" && shown.length < 2) return;
      const result = block.kind === "watch" ? watchTable(nodeId, shown) : comparisonTable(nodeId, shown);
      if (result !== null) place(result, `${shown.map((e) => e.asset.name).join(" vs ")} · ${BLOCK_TITLE[block.kind]}`, [...new Set(shown.map((e) => e.source))].join(", "));
    } else if (block.kind === "price" && plan.blocks.some((b) => b.kind === "trend" && b.entity === block.entity)) {
      // The trend card already leads with this asset's price read.
      return;
    } else if (subject === null) {
      const slot = entities.get(block.entity);
      skipped.add(typeof slot === "string" ? slot : `${block.kind} for ${block.entity} (not loaded)`);
    } else {
      place(compileBlock(block, nodeId, subject), blockTitle(block.kind, subject.asset), subject.source);
    }
  });
  return { placed, skipped: [...skipped] };
}
