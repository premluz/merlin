import { TradableAssetSchema, type TradableAsset } from "../contracts/tradableAsset";
import equityJson from "../../universe/fixtures/equity-example.json";
import cryptoJson from "../../universe/fixtures/crypto-example.json";
import { resolveEntityDetail } from "./entityDetail";

// Phase 20 WO-1: replaces entityDetail.ts's resolveEntityDetail. Two
// golden fixtures only (the schema's own acceptance test, per the phase
// order) — every other entity in the universe (mock-filled Discover grid
// cards, unmigrated real entities like Halberg Materials/NordBond) has no
// TradableAsset fixture yet, by design at this proof-of-concept stage.
// Template fallback (2026-10-14, direct order — supersedes the 2026-08-15
// "not yet available" empty state): any other entity Discover can surface
// renders one of the two fixtures as a template, with only its identity
// (id, name, symbol) swapped in — header, chart labels and prose name
// references follow; the rest of the content is the template's as-is.
const FIXTURES: Record<string, unknown> = {
  [equityJson.id]: equityJson,
  [cryptoJson.id]: cryptoJson,
};

// Crypto-shaped entities take the crypto template; everything else (equity,
// bonds, funds, commodities) takes the equity one. Whole words only:
// "Tokenized Covered Bond" is a bond, not a token.
const CRYPTO_PATTERN = /\b(crypto|token|stablecoin|coin|dao|defi)\b/i;

// Ticker for an entity with no authored symbol: initials of its words
// (numbers dropped), or the first four letters of a single-word name.
function deriveSymbol(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^[a-z]/i.test(word));
  const symbol = words.length > 1 ? words.map((word) => word[0]).join("") : (words[0] ?? name).slice(0, 4);
  return symbol.slice(0, 4).toUpperCase();
}

const FIXTURE_SYMBOLS: Record<string, string> = {
  [equityJson.id]: equityJson.symbol,
  [cryptoJson.id]: cryptoJson.symbol,
};

// The ticker Entity Detail shows for an entity, without resolving the whole
// asset: authored symbol for the two fixtures, derived for everything else.
export function assetSymbol(id: string, name: string): string {
  return FIXTURE_SYMBOLS[id] ?? deriveSymbol(name);
}

// Literal (not regex) replace inside a JSON string; both sides escaped the
// same way JSON escapes them, so a name can never break the document.
function replaceInJson(json: string, from: string, to: string): string {
  const escape = (value: string) => JSON.stringify(value).slice(1, -1);
  return json.split(escape(from)).join(escape(to));
}

function parse(raw: unknown): TradableAsset | undefined {
  const result = TradableAssetSchema.safeParse(raw);
  return result.success ? result.data : undefined;
}

function resolveFromTemplate(id: string): TradableAsset | undefined {
  const entity = resolveEntityDetail(id);
  if (!entity) return undefined;
  const template = CRYPTO_PATTERN.test(`${entity.type} ${entity.category ?? ""}`) ? cryptoJson : equityJson;
  const symbol = deriveSymbol(entity.name);
  let json = JSON.stringify(template);
  json = replaceInJson(json, template.name, entity.name);
  json = replaceInJson(json, template.symbol, symbol);
  const raw: unknown = JSON.parse(json);
  const asset = parse(raw);
  if (!asset) return undefined;
  return { ...asset, id, related: asset.related.filter((peer) => peer.id !== id) };
}

export function resolveTradableAsset(id: string): TradableAsset | undefined {
  const fixture = FIXTURES[id];
  return fixture ? parse(fixture) : resolveFromTemplate(id);
}
