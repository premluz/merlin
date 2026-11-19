import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { ENTITY_NAMES } from "./sceneEntities.ts";

// Phase 27: a cheap model will map an asset it can't find onto a similar id
// (seen live 2026-11-19: "AMD" -> us-amzn, twice, despite a prompt rule). When
// the question names assets, every chosen asset must be named in it; when it
// names none ("biggest tech stocks"), the model's picks stand, since panel
// titles are written from the loaded data and can't mislabel them.

// Only identity fields are read, so callers and tests can pass any asset-like value.
export type NamedAsset = Pick<TradableAsset, "id" | "symbol" | "name">;

const MIN_PREFIX = 4;

const words = (text: string): string[] => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export function isNamedIn(query: string, asset: NamedAsset): boolean {
  const queryWords = words(query);
  const symbol = asset.symbol.toLowerCase();
  const nameWord = words(asset.name)[0];
  const names = new Set([symbol, asset.id, ...(nameWord === undefined ? [] : [nameWord]), ...(ENTITY_NAMES[asset.id] ?? [])]);
  // "google" names GOOGL; a short ticker like "V" must match exactly.
  const phrase = ` ${queryWords.join(" ")} `;
  // Multi-word names ("home depot") match as a phrase.
  return queryWords.some((w) => names.has(w) || (symbol.length >= MIN_PREFIX && w.startsWith(symbol))) || [...names].some((n) => n.includes(" ") && phrase.includes(` ${n} `));
}

/** Ids of chosen assets to drop: those the question doesn't name, when it names any. */
export function ungroundedIds(query: string, assets: readonly NamedAsset[]): Set<string> {
  const named = assets.filter((asset) => isNamedIn(query, asset));
  if (named.length === 0) return new Set();
  return new Set(assets.filter((asset) => !named.includes(asset)).map((asset) => asset.id));
}

/** A gap is real only if the user named it and it isn't one of the shown assets (the model pads this list). */
export function trueGaps(query: string, notCovered: readonly string[], shown: readonly NamedAsset[]): string[] {
  const queryWords = new Set(words(query));
  return notCovered.filter((term) => words(term).every((w) => queryWords.has(w)) && !shown.some((asset) => isNamedIn(term, asset)));
}
