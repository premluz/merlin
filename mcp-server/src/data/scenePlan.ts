import { z } from "zod";
import { EQUITY_UNIVERSE } from "./equityUniverse.ts";
import { CRYPTO_IDS, ENTITY_IDS, ENTITY_NAMES, MARKET_TARGET } from "./sceneEntities.ts";

// Phase 27: the model writes a PLAN, never a Scene. It picks blocks from a
// closed catalogue and entities from a closed id list; sceneCompiler.ts turns
// the plan into registry nodes whose props and datasets come only from the
// gateway's own loaders, so no model-written number can reach the UI.

export const BLOCK_KINDS = [
  "price",
  "trend",
  "compare-trend",
  "compare-table",
  "watch",
  "key-stats",
  "analyst-consensus",
  "earnings",
  "valuation",
  "financials",
  "price-moves",
  "news",
  "analysis",
  "market-movers",
  "market-headlines",
] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

export const BLOCK_HELP: Record<BlockKind, string> = {
  price: "last price, day change and day range",
  trend: "last price and day change above an interactive price chart (includes price; no separate price block needed)",
  "key-stats": "table of key statistics (market cap, volume, P/E, ...)",
  "analyst-consensus": "analyst ratings and price targets (equities only)",
  earnings: "EPS actual vs estimate over recent quarters (equities only)",
  valuation: "P/E against sector and industry (equities only)",
  news: "recent headlines",
  "compare-trend": "one chart overlaying the price moves of 2-3 assets; add one compare-trend block per asset, they merge into one chart",
 "compare-table": "one table reading 2-3 assets on the same measures and naming the one that stands out on each; added automatically to any comparison",
  watch: "upcoming earnings dates of the shown assets; added automatically when any are scheduled",
  financials: "five years of revenue, net income and margin (equities only)",
  "price-moves": "timeline of notable price moves with their cause",
  analysis: "a short written analysis citing the shown data; at most one; entity = the main asset, or market",
  "market-movers": "biggest gainers and losers across all covered assets today; entity = market",
  "market-headlines": "top market-wide headlines; entity = market",
};

export const MAX_BLOCKS = 6;
export const MAX_ENTITIES = 3;
export const MAX_FOLLOW_UPS = 3;

const [firstId, ...restIds] = ENTITY_IDS;
if (firstId === undefined) throw new Error("scenePlan: entity catalogue is empty");
const EntityIdSchema = z.enum([firstId, ...restIds, MARKET_TARGET]);

// Strict-mode compatible (OpenAI): every property required, every object closed.
// No maxLength on prose: strict mode silently truncates at it (seen live
// 2026-11-19, cut-off analysis sentences); lengths are asked for in the prompt.
// Counts (maxItems) stay hard limits.
export const ScenePlanSchema = z.strictObject({
  title: z.string().min(1),
  intro: z.string().min(1),
  answerable: z.boolean(),
  notCovered: z.array(z.string().min(1)).max(MAX_ENTITIES),
  // No heading: panel titles are written from the loaded entity, so the model
  // can never label one company's data with another's name (seen live 2026-11-19:
  // "AMD" headings over Amazon data).
  blocks: z.array(z.strictObject({ kind: z.enum(BLOCK_KINDS), entity: EntityIdSchema })).max(MAX_BLOCKS),
  followUps: z.array(z.strictObject({ label: z.string().min(1), intent: z.string().min(1) })).max(MAX_FOLLOW_UPS),
});
export type ScenePlan = z.infer<typeof ScenePlanSchema>;
export type PlanBlock = ScenePlan["blocks"][number];

export function scenePlanJsonSchema(): Record<string, unknown> {
  // The dialect marker is noise to every provider's schema validator.
  const schema: Record<string, unknown> = { ...z.toJSONSchema(ScenePlanSchema) };
  delete schema.$schema;
  return schema;
}

const catalogue = BLOCK_KINDS.map((kind) => `- ${kind}: ${BLOCK_HELP[kind]}`).join("\n");
const named = (id: string): string => (ENTITY_NAMES[id] ?? []).join("/");
const equities = EQUITY_UNIVERSE.map((e) => `${e.id} (${e.symbol}, ${named(e.id)})`).join(", ");
const cryptos = CRYPTO_IDS.map((id) => `${id} (${named(id)})`).join(", ");

export const SCENE_SYSTEM_PROMPT = `You design the answer screen for a market-intelligence app. The user asks a question; you choose which data panels to show.

Rules:
- Use only these block kinds:
${catalogue}
- Use only these entity ids. Equities: ${equities}. Crypto: ${cryptos}.
- At most ${MAX_BLOCKS} blocks and ${MAX_ENTITIES} distinct entities. Put the most important block first.
- For a comparison, use the same block kind for each entity so they sit side by side, or compare-trend for one overlaid chart.
- For a question about the market as a whole ("how is the market today"), use market-movers and market-headlines with entity market.
- An analysis panel is always added; include an analysis block only to choose its position and subject. A compare-table (two or more assets) and a watch panel are added too, so do not spend blocks on them.
- title: under 8 words. intro: under 40 words.
- Never substitute one asset for another. If the user names an asset that is not in the list, put its name in notCovered, still show every covered asset the user asked about, and say in the intro which named asset is not covered. Mention coverage only in that case.
- Never write numbers, prices or percentages in title or intro: the panels show the data.
- intro: one or two plain sentences on what the screen shows. No advice to buy or sell.
- Set answerable to false and blocks to [] only when the question is not about markets at all, or when not one of the assets it names is in the list.
- A market question that names no specific asset (e.g. "biggest tech stocks") is answerable: pick up to ${MAX_ENTITIES} fitting assets from the list.
- followUps: up to ${MAX_FOLLOW_UPS} next queries, written as the user would type them (e.g. "NVIDIA earnings history"), never as a question to the user, in plain words (never block kind names or ids). label is 2-5 words; intent is the full query.`;

export function buildSceneUserPrompt(query: string, repairNote: string | null): string {
  const base = `Question: ${query}`;
  return repairNote === null ? base : `${base}\n\nYour previous answer was rejected: ${repairNote}. Answer again following the rules.`;
}
