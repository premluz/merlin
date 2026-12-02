import entitiesJson from "../../universe/entities.json";
import { getMarketAssets, type MarketAsset } from "./assetDiscovery";
import { CATEGORY_LABELS, getMockFilledAssets } from "./assetDiscoveryMock";
import { assetSymbol } from "./tradableAsset";
import type { LiveFundamentals } from "../contracts/liveData";
import fundamentalsJson from "../../universe/equityFundamentals.json";

interface UniverseAttribute {
  label: string;
  value: string | number;
}

interface UniverseEntityRecord {
  entity?: { attributes?: UniverseAttribute[] };
  venue?: string;
}

// Authored demo fundamentals (universe/equityFundamentals.json; approximate
// for the real-name equities, invented for South Bow) exist
// only for equities; bonds, funds, commodities and crypto have none, and
// none is invented for them — their cells render empty.
export interface EquityFundamentals {
  sector: string;
  fy1GrowthPct: number;
  earningsDate: string | null;
  earningsIsEstimate: boolean;
  ebitda: number;
  pe: number;
  evSales: number;
  avgVolume: number;
}

const entities = entitiesJson as Record<string, UniverseEntityRecord>;
const fundamentals = fundamentalsJson as Record<string, EquityFundamentals>;

// Matches Discover's own fill, so every card you can browse can be screened.
const CARDS_PER_CATEGORY = 12;

// Screener criteria (2026-10-25): Discover's category filter, generalized to
// numeric ranges and jurisdiction. `undefined` / empty = that criterion is off.
export interface ScreenerCriteria {
  categories: string[];
  yieldMin: number;
  yieldMax: number;
  marketCapMin: number;
  riskMax: number;
  jurisdictions: string[];
}

export const YIELD_BOUNDS = { min: 0, max: 12 } as const;
export const RISK_BOUNDS = { min: 0, max: 100 } as const;
export const MARKET_CAP_TIERS = [
  { value: 0, label: 'Any' },
  { value: 100_000_000, label: '$100M+' },
  { value: 1_000_000_000, label: '$1B+' },
  { value: 5_000_000_000, label: '$5B+' },
  { value: 10_000_000_000, label: '$10B+' },
] as const;

export const DEFAULT_CRITERIA: ScreenerCriteria = {
  categories: [],
  yieldMin: YIELD_BOUNDS.min,
  yieldMax: YIELD_BOUNDS.max,
  marketCapMin: 0,
  riskMax: RISK_BOUNDS.max,
  jurisdictions: [],
};

export interface ScreenerAsset {
  asset: MarketAsset;
  marketCap: number | undefined;
  riskScore: number | undefined;
  jurisdiction: string | undefined;
  ticker: string;
  currency: 'USD' | 'EUR';
  sector: string;
  exchange: string | undefined;
  equity: EquityFundamentals | undefined;
  // Live-mode fundamentals (gateway), read only where `equity` is undefined.
  live?: LiveFundamentals;
}

const MAGNITUDE: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };

// "$8.6B" / "$185M" → dollars. Anything else → undefined (never guessed).
function parseMoney(value: string | number): number | undefined {
  if (typeof value === 'number') return value;
  const match = /^\$?([\d.,]+)\s*([KMBT])?$/i.exec(value.trim());
  if (!match?.[1]) return undefined;
  const amount = Number.parseFloat(match[1].replace(/,/g, ''));
  return Number.isFinite(amount) ? amount * (MAGNITUDE[match[2]?.toUpperCase() ?? ''] ?? 1) : undefined;
}

function attribute(entityId: string, ...labels: string[]): string | number | undefined {
  const attrs = entities[entityId]?.entity?.attributes ?? [];
  return attrs.find((attr) => labels.includes(attr.label))?.value;
}

function parseRiskScore(value: string | number | undefined): number | undefined {
  if (value === undefined) return undefined;
  const match = /^(\d+(?:\.\d+)?)\s*\/\s*100$/.exec(String(value));
  return match?.[1] ? Number.parseFloat(match[1]) : undefined;
}

// Risk score and jurisdiction are authored only for the tracked universe
// entities (RiskLens / issuer records); Discover's generated filler assets
// carry neither, and none is invented here — a row without a value simply
// never matches a filter on it.
export function getScreenerAssets(): ScreenerAsset[] {
  return getMockFilledAssets(getMarketAssets(), CARDS_PER_CATEGORY).map((asset) => {
    const jurisdiction = attribute(asset.id, 'Jurisdiction');
    const equity = fundamentals[asset.id];
    const exchange = attribute(asset.id, 'Exchange') ?? entities[asset.id]?.venue;
    return {
      ticker: assetSymbol(asset.id, asset.name),
      // Euro-denominated paper is the only non-USD quote in the universe.
      currency: String(asset.outstanding ?? attribute(asset.id, 'Outstanding') ?? '').startsWith('€') ? 'EUR' : 'USD',
      sector: equity?.sector ?? CATEGORY_LABELS[asset.category] ?? asset.type,
      exchange: exchange === undefined ? undefined : String(exchange),
      equity,
      asset,
      marketCap: asset.marketCap ?? (() => {
        const raw = attribute(asset.id, 'Market cap', 'Market Cap');
        return raw === undefined ? undefined : parseMoney(raw);
      })(),
      riskScore: parseRiskScore(attribute(asset.id, 'RiskLens score')),
      jurisdiction: jurisdiction === undefined ? undefined : String(jurisdiction),
    };
  });
}

export function availableJurisdictions(assets: ScreenerAsset[]): string[] {
  return [...new Set(assets.flatMap((row) => (row.jurisdiction ? [row.jurisdiction] : [])))].sort();
}

export function applyCriteria(rows: ScreenerAsset[], criteria: ScreenerCriteria): ScreenerAsset[] {
  const yieldActive = criteria.yieldMin > YIELD_BOUNDS.min || criteria.yieldMax < YIELD_BOUNDS.max;
  const riskActive = criteria.riskMax < RISK_BOUNDS.max;
  return rows.filter((row) => {
    if (criteria.categories.length > 0 && !criteria.categories.includes(row.asset.category)) return false;
    if (yieldActive && (row.asset.yield === undefined || row.asset.yield < criteria.yieldMin || row.asset.yield > criteria.yieldMax)) return false;
    if (criteria.marketCapMin > 0 && (row.marketCap === undefined || row.marketCap < criteria.marketCapMin)) return false;
    if (riskActive && (row.riskScore === undefined || row.riskScore > criteria.riskMax)) return false;
    if (criteria.jurisdictions.length > 0 && (row.jurisdiction === undefined || !criteria.jurisdictions.includes(row.jurisdiction))) return false;
    return true;
  });
}

export function categoriesIn(rows: ScreenerAsset[]): string[] {
  return [...new Set(rows.map((row) => row.asset.category))];
}
