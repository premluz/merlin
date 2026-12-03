import { applyCriteria, DEFAULT_CRITERIA, type ScreenerAsset, type ScreenerCriteria } from "./screener";

const BILLION = 1_000_000_000;

/** What a preset is about, for its icon; the shell maps each kind to a glyph. */
export type PresetKind = "income" | "safety" | "bonds" | "credit" | "large-cap" | "crypto";

export interface ScreenerPreset {
  id: string;
  title: string;
  description: string;
  kind: PresetKind;
  /** Only the criteria the preset sets; everything else stays at its default. */
  patch: Partial<ScreenerCriteria>;
}

// Screener starting points (2026-12-03, direct order, reference: a "Popular
// Screens" grid). Each one is an ordinary set of criteria, so the filter bar
// shows exactly what was applied and every pill can be changed after. Demo and
// live get their own lists because they screen different data: the demo
// universe has bonds, funds and issuer risk scores, the live feed has only
// crypto and equities, with yield only as an equity dividend. Values were
// chosen against the data each one screens (see screenerPresets.test.ts).
export const DEMO_PRESETS: ScreenerPreset[] = [
  { id: "high-income", title: "High income", description: "Anything paying 6% or more, across every asset class.", kind: "income", patch: { yieldMin: 6 } },
  { id: "low-risk-yield", title: "Low-risk yield", description: "Tracked issuers yielding 4% or more with a RiskLens score of 40 or less.", kind: "safety", patch: { yieldMin: 4, riskMax: 40 } },
  { id: "covered-bonds", title: "Covered bonds above 5%", description: "Tokenized covered bonds yielding at least 5%.", kind: "bonds", patch: { categories: ["covered-bond"], yieldMin: 5 } },
  { id: "high-yield-credit", title: "High-yield credit", description: "Credit funds paying 8.5% or more.", kind: "credit", patch: { categories: ["credit-fund"], yieldMin: 8.5 } },
  { id: "mega-cap-stocks", title: "Mega-cap stocks", description: "Companies worth $10B or more.", kind: "large-cap", patch: { categories: ["equity"], marketCapMin: 10 * BILLION } },
  { id: "large-cap-crypto", title: "Large-cap crypto", description: "Coins and tokens worth $10B or more.", kind: "crypto", patch: { categories: ["crypto"], marketCapMin: 10 * BILLION } },
];

export const LIVE_PRESETS: ScreenerPreset[] = [
  { id: "mega-cap-stocks", title: "Mega-cap stocks", description: "Companies worth $10B or more.", kind: "large-cap", patch: { categories: ["equity"], marketCapMin: 10 * BILLION } },
  { id: "dividend-payers", title: "Dividend payers", description: "Stocks with a dividend yield of 2% or more.", kind: "income", patch: { categories: ["equity"], yieldMin: 2 } },
  { id: "high-dividend", title: "High dividend", description: "Stocks yielding 4% or more.", kind: "income", patch: { categories: ["equity"], yieldMin: 4 } },
  { id: "large-cap-dividend", title: "Large-cap dividend payers", description: "Companies worth $10B or more that yield 2% or more.", kind: "safety", patch: { categories: ["equity"], marketCapMin: 10 * BILLION, yieldMin: 2 } },
  { id: "large-cap-crypto", title: "Large-cap crypto", description: "Coins and tokens worth $10B or more.", kind: "crypto", patch: { categories: ["crypto"], marketCapMin: 10 * BILLION } },
  { id: "crypto-over-1b", title: "Crypto above $1B", description: "Coins and tokens worth $1B or more.", kind: "crypto", patch: { categories: ["crypto"], marketCapMin: BILLION } },
];

/** The full criteria a preset applies: its own values over the defaults, so nothing from an earlier screen carries over. */
export function presetCriteria(preset: ScreenerPreset): ScreenerCriteria {
  return { ...DEFAULT_CRITERIA, ...preset.patch };
}

/** How many rows a preset would return, shown on its card before it is chosen. */
export function presetMatchCount(rows: ScreenerAsset[], preset: ScreenerPreset): number {
  return applyCriteria(rows, presetCriteria(preset)).length;
}
