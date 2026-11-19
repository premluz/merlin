import { z } from "zod";
import { EQUITY_UNIVERSE } from "./equityUniverse.ts";

// Phase 27: the model writes a PLAN, never a Scene. It picks blocks from a
// closed catalogue and entities from a closed id list; sceneCompiler.ts turns
// the plan into registry nodes whose props and datasets come only from the
// gateway's own loaders, so no model-written number can reach the UI.

// CoinGecko ids the gateway's crypto loader accepts; kept short so the
// strict-mode enum stays small enough for the cheapest model.
export const CRYPTO_IDS = ["bitcoin", "ethereum", "solana", "ripple", "binancecoin", "cardano", "dogecoin"] as const;
export const ENTITY_IDS: readonly string[] = [...EQUITY_UNIVERSE.map((e) => e.id), ...CRYPTO_IDS];

// Everyday names per id, lowercase: shown to the model (it declined "google"
// and "visa" with tickers alone, 2026-11-19) and used by sceneGrounding.ts.
export const ENTITY_NAMES: Record<string, readonly string[]> = {
  "us-aapl": ["apple"],
  "us-msft": ["microsoft"],
  "us-nvda": ["nvidia"],
  "us-amzn": ["amazon"],
  "us-googl": ["alphabet", "google"],
  "us-meta": ["meta", "facebook", "instagram"],
  "us-tsla": ["tesla"],
  "us-avgo": ["broadcom"],
  "us-jpm": ["jpmorgan", "chase"],
  "us-v": ["visa"],
  "us-wmt": ["walmart"],
  "us-xom": ["exxon", "exxonmobil"],
  "us-unh": ["unitedhealth"],
  "us-lly": ["lilly"],
  "us-jnj": ["johnson"],
  "us-pg": ["procter", "gamble"],
  "us-ma": ["mastercard"],
  "us-cost": ["costco"],
  "us-hd": ["home depot"],
  "us-nflx": ["netflix"],
  bitcoin: ["bitcoin", "btc"],
  ethereum: ["ethereum", "eth", "ether"],
  solana: ["solana", "sol"],
  ripple: ["xrp", "ripple"],
  binancecoin: ["bnb", "binance"],
  cardano: ["cardano", "ada"],
  dogecoin: ["dogecoin", "doge"],
};

export const BLOCK_KINDS = ["price", "trend", "key-stats", "analyst-consensus", "earnings", "valuation", "news"] as const;
export type BlockKind = (typeof BLOCK_KINDS)[number];

export const BLOCK_HELP: Record<BlockKind, string> = {
  price: "last price, day change and day range",
  trend: "interactive price chart",
  "key-stats": "table of key statistics (market cap, volume, P/E, ...)",
  "analyst-consensus": "analyst ratings and price targets (equities only)",
  earnings: "EPS actual vs estimate over recent quarters (equities only)",
  valuation: "P/E against sector and industry (equities only)",
  news: "recent headlines",
};

export const MAX_BLOCKS = 6;
export const MAX_ENTITIES = 3;
export const MAX_FOLLOW_UPS = 3;

const [firstId, ...restIds] = ENTITY_IDS;
if (firstId === undefined) throw new Error("scenePlan: entity catalogue is empty");
const EntityIdSchema = z.enum([firstId, ...restIds]);

// Strict-mode compatible (OpenAI): every property required, every object closed.
export const ScenePlanSchema = z.strictObject({
  title: z.string().min(1).max(80),
  intro: z.string().min(1).max(400),
  answerable: z.boolean(),
  notCovered: z.array(z.string().min(1).max(60)).max(MAX_ENTITIES),
  // No heading: panel titles are written from the loaded entity, so the model
  // can never label one company's data with another's name (seen live 2026-11-19:
  // "AMD" headings over Amazon data).
  blocks: z.array(z.strictObject({ kind: z.enum(BLOCK_KINDS), entity: EntityIdSchema })).max(MAX_BLOCKS),
  followUps: z.array(z.strictObject({ label: z.string().min(1).max(80), intent: z.string().min(1).max(160) })).max(MAX_FOLLOW_UPS),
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
- For a comparison, use the same block kind for each entity so they sit side by side.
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
