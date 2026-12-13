import { z } from 'zod';
import fundamentalsJson from '../../../universe/equityFundamentals.json';
import type { MarketAsset } from '../assetDiscovery';
import { demoMarketAssets } from '../demoMarketPulse';

// The demo universe's priced assets with the fundamentals the universe holds
// for them: the one list the demo market and comparison answers both read, so
// they agree with Market Pulse and Discover figure for figure.
const FundamentalsSchema = z.record(z.string(), z.object({
  sector: z.string().min(1),
  fy1GrowthPct: z.number(),
  earningsDate: z.iso.date(),
  pe: z.number(),
  evSales: z.number(),
}));
const fundamentals = FundamentalsSchema.parse(fundamentalsJson);

export type DemoFundamentals = z.infer<typeof FundamentalsSchema>[string];

export interface DemoAsset {
  asset: MarketAsset;
  /** The ticker when the asset has one, otherwise its name. */
  label: string;
  day: number;
  week: number | null;
  /** Equities only. */
  fundamentals: DemoFundamentals | null;
  /** The sector for an equity, "Crypto" for everything else listed. */
  group: string;
}

const CRYPTO_GROUP = 'Crypto';
const STABLECOIN = 'Stablecoin';

/** Stablecoins are left out: a peg that holds is not a market move. */
export function demoAssets(): DemoAsset[] {
  return demoMarketAssets()
    .filter((asset) => asset.type !== STABLECOIN)
    .map((asset) => {
      const facts = fundamentals[asset.id] ?? null;
      return {
        asset,
        label: asset.symbol ?? asset.name,
        day: asset.delta24hPercent ?? asset.deltaRecent,
        week: asset.delta7dPercent ?? null,
        fundamentals: facts,
        group: facts?.sector ?? CRYPTO_GROUP,
      };
    });
}

export const entityCell = (entry: DemoAsset): { entityId: string; label: string } => ({
  entityId: entry.asset.id,
  // "XRP · XRP" says nothing twice: a name that is its own ticker stands alone.
  label: entry.asset.symbol === undefined || entry.asset.symbol === entry.asset.name ? entry.asset.name : `${entry.asset.symbol} · ${entry.asset.name}`,
});
