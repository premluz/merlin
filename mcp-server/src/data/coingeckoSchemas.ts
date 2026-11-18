import { z } from "zod";

// Lenient on purpose: real payloads carry nulls (stablecoins have no
// max_supply, many coins no genesis_date) and CoinGecko returns {} instead
// of a value for some per-currency maps.
const num = z.number().nullable().optional();
const perCurrency = z.object({ usd: num }).partial().nullable().optional();

export const MarketRowSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: z.string().min(1),
  image: z.string().nullable().optional(),
  current_price: num,
  market_cap: num,
  total_volume: num,
  price_change_percentage_24h: num,
  price_change_percentage_7d_in_currency: num,
  sparkline_in_7d: z.object({ price: z.array(z.number()) }).nullable().optional(),
  last_updated: z.string().nullable().optional(),
});
export type MarketRow = z.infer<typeof MarketRowSchema>;
export const MarketsSchema = z.array(MarketRowSchema);

export const CoinDetailSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: z.string().min(1),
  image: z.object({ small: z.string().nullable().optional(), large: z.string().nullable().optional() }).nullable().optional(),
  asset_platform_id: z.string().nullable().optional(),
  hashing_algorithm: z.string().nullable().optional(),
  categories: z.array(z.string().nullable()).optional(),
  genesis_date: z.string().nullable().optional(),
  description: z.object({ en: z.string().nullable().optional() }).optional(),
  links: z.object({ homepage: z.array(z.string()).optional() }).optional(),
  last_updated: z.string().nullable().optional(),
  market_data: z.object({
    current_price: perCurrency,
    high_24h: perCurrency,
    low_24h: perCurrency,
    market_cap: perCurrency,
    fully_diluted_valuation: perCurrency,
    total_volume: perCurrency,
    ath: perCurrency,
    atl: perCurrency,
    price_change_24h: num,
    price_change_percentage_24h: num,
    circulating_supply: num,
    total_supply: num,
    max_supply: num,
    last_updated: z.string().nullable().optional(),
  }),
});
export type CoinDetail = z.infer<typeof CoinDetailSchema>;

export const MarketChartSchema = z.object({
  prices: z.array(z.tuple([z.number(), z.number()])),
});
export type MarketChart = z.infer<typeof MarketChartSchema>;
