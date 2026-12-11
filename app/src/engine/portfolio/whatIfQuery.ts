import type { ValuedHolding } from '../liveData/liveHoldings';
import { sectorOf } from './exposure';

// Reads a what-if question against the user's own holdings, in the browser.
// A question is only taken when its target is something actually held (a
// symbol, a held asset's name, a sector that has holdings, or a whole class);
// anything else returns null and is answered as it would have been anyway.

export type WhatIfScope =
  | { type: 'all' }
  | { type: 'class'; assetClass: 'equity' | 'crypto' }
  | { type: 'sector'; sector: string }
  | { type: 'symbol'; symbol: string };

export type WhatIf =
  | { kind: 'sell'; symbol: string; fraction: number }
  | { kind: 'shock'; scope: WhatIfScope; pct: number }
  | { kind: 'limits' };

const PERCENT = 100;
const MIN_PREFIX = 4;
const FRACTION_WORDS: Readonly<Record<string, number>> = { all: 1, half: 1 / 2, 'a third': 1 / 3, 'a quarter': 1 / 4 };
const ALL_WORDS = new Set(['market', 'markets', 'everything', 'portfolio', 'all']);
const EQUITY_WORDS = new Set(['stocks', 'stock', 'equities', 'shares']);
const CRYPTO_WORDS = new Set(['crypto', 'cryptocurrencies', 'coins']);
const FILLER = /\b(my|the|our|whole|entire|all of|position|positions|holding|holdings|sector|stake|in|of)\b/g;

const SHAPE = /\b(what|how)\b/i;
const VERBS = /\b(sell|sold|selling|trim|drops?|falls?|fell|crash(es)?|declines?|slides?|loses?|rises?|gains?|rall(y|ies)|jumps?|limits?)\b/i;
const SELL = /\b(?:sell|sold|selling|trim)\s+(?:(all|half|a third|a quarter|\d+(?:\.\d+)?\s*%)\s+(?:of\s+)?)?(.+)$/i;
const DOWN = 'drop|fall|decline|crash|slide|loss';
const UP = 'rise|gain|rally|jump';
// "a 20% drop in tech" and "tech drops 20%".
const SHOCK_NOUN = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*%\\s+(${DOWN}|${UP})\\s+(?:in|of|for|on|across)\\s+(.+)$`, 'i');
// "a 20% tech drop".
const SHOCK_MID = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*%\\s+(.+?)\\s+(${DOWN}|${UP})\\b`, 'i');
const SHOCK_VERB = new RegExp(`\\bif\\s+(.+?)\\s+(drops?|falls?|fell|declines?|crash(?:es)?|slides?|loses?|rises?|gains?|rall(?:y|ies)|jumps?)\\s+(?:by\\s+)?(\\d+(?:\\.\\d+)?)\\s*%`, 'i');
const LIMITS = /\b(under|within|inside|below|back to)\b.*\blimits?\b/i;
const IS_UP = new RegExp(`^(${UP}|rises|gains|rallies|jumps)$`, 'i');

/** Cheap test made before any price is fetched: could this be a what-if at all? */
export function looksLikeWhatIf(query: string): boolean {
  return SHAPE.test(query) && VERBS.test(query);
}

const clean = (target: string): string => target.toLowerCase().replace(/[?.!,]/g, ' ').replace(FILLER, ' ').replace(/\s+/g, ' ').trim();

function heldSymbol(target: string, holdings: readonly ValuedHolding[]): string | null {
  const words = new Set(target.split(' '));
  for (const holding of holdings) {
    const symbol = holding.position.symbol.toUpperCase();
    const name = (holding.match?.name ?? holding.position.name ?? '').toLowerCase();
    if (words.has(symbol.toLowerCase()) || (name !== '' && name === target)) return symbol;
  }
  return null;
}

function scopeOf(rawTarget: string, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): WhatIfScope | null {
  const target = clean(rawTarget);
  if (target === '') return null;
  const symbol = heldSymbol(target, holdings);
  if (symbol !== null) return { type: 'symbol', symbol };
  const words = target.split(' ');
  if (words.some((word) => CRYPTO_WORDS.has(word))) return { type: 'class', assetClass: 'crypto' };
  if (words.some((word) => EQUITY_WORDS.has(word))) return { type: 'class', assetClass: 'equity' };
  // A sector counts only when a holding sits in it; "tech" finds "Technology".
  const held = new Set(holdings.map((holding) => sectorOf(holding, sectors)));
  const sector = [...held].find((name) => {
    const lower = name.toLowerCase();
    return target.includes(lower) || words.some((word) => word.length >= MIN_PREFIX && lower.startsWith(word));
  });
  if (sector !== undefined) return { type: 'sector', sector };
  return words.some((word) => ALL_WORDS.has(word)) ? { type: 'all' } : null;
}

function fractionOf(amount: string | undefined): number | null {
  if (amount === undefined) return 1;
  const word = FRACTION_WORDS[amount.toLowerCase()];
  if (word !== undefined) return word;
  const pct = Number.parseFloat(amount);
  return pct > 0 && pct <= PERCENT ? pct / PERCENT : null;
}

function shockOf(target: string, direction: string, amount: string, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): WhatIf | null {
  const scope = scopeOf(target, holdings, sectors);
  const size = Number.parseFloat(amount);
  if (scope === null || !(size > 0)) return null;
  const pct = IS_UP.test(direction) ? size : -size;
  // A fall of 100% or more is not a price move this can value.
  return pct <= -PERCENT ? null : { kind: 'shock', scope, pct };
}

export function parseWhatIf(query: string, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): WhatIf | null {
  if (!looksLikeWhatIf(query)) return null;
  const sell = SELL.exec(query);
  if (sell !== null) {
    const fraction = fractionOf(sell[1]);
    const symbol = heldSymbol(clean(sell[2] ?? ''), holdings);
    return fraction === null || symbol === null ? null : { kind: 'sell', symbol, fraction };
  }
  const noun = SHOCK_NOUN.exec(query);
  if (noun !== null) return shockOf(noun[3] ?? '', noun[2] ?? '', noun[1] ?? '', holdings, sectors);
  const mid = SHOCK_MID.exec(query);
  if (mid !== null) return shockOf(mid[2] ?? '', mid[3] ?? '', mid[1] ?? '', holdings, sectors);
  const verb = SHOCK_VERB.exec(query);
  if (verb !== null) return shockOf(verb[1] ?? '', verb[2] ?? '', verb[3] ?? '', holdings, sectors);
  return LIMITS.test(query) ? { kind: 'limits' } : null;
}
