import { FxRatesSchema, type FxRates } from "../../../app/src/contracts/liveData.ts";
import type { Cache, CacheResult } from "./cache.ts";
import { GatewayError } from "./errors.ts";
import { fetchText } from "./httpJson.ts";

// European Central Bank euro reference rates: one XML file, published once
// each working day around 16:00 CET, free and keyless. Shape checked against
// the live feed on 2026-11-27: <Cube time='YYYY-MM-DD'> wrapping one
// <Cube currency='USD' rate='1.0957'/> per currency, all against the euro.
export const FX_SOURCE = "ecb";
export const ECB_DAILY_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
// The file changes once a day; six hours picks up a new one the same afternoon.
export const FX_TTL_MS = 6 * 60 * 60_000;
const CACHE_KEY = "fx-ecb-daily";
const BASE = "EUR";
const QUOTE = "USD";
const DATE = /<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]/;
const RATE = /<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]\s*\/>/g;

const invalid = (message: string): GatewayError => new GatewayError("invalid-upstream-shape", `${FX_SOURCE}: ${message}`, FX_SOURCE);

/** Euro-based rates as published: units of each currency per one euro. */
export function parseEcbRates(xml: string): { date: string; perEuro: Record<string, number> } {
  const date = DATE.exec(xml)?.[1];
  if (date === undefined) throw invalid("no dated <Cube time=...> in the reference-rate file");
  const perEuro: Record<string, number> = { [BASE]: 1 };
  for (const [, currency, raw] of xml.matchAll(RATE)) {
    const rate = Number(raw);
    if (currency === undefined || !Number.isFinite(rate) || rate <= 0) throw invalid(`rate "${raw}" for ${currency ?? "?"} is not a positive number`);
    perEuro[currency] = rate;
  }
  return { date, perEuro };
}

// One unit of C is (1 / perEuro[C]) euros, and a euro is perEuro.USD dollars.
export function toUsdRates(ecb: { date: string; perEuro: Record<string, number> }): FxRates {
  const usdPerEuro = ecb.perEuro[QUOTE];
  if (usdPerEuro === undefined) throw invalid("the reference-rate file has no USD rate to restate the others against");
  const usdPer = Object.fromEntries(Object.entries(ecb.perEuro).map(([currency, perEuro]) => [currency, usdPerEuro / perEuro]));
  return FxRatesSchema.parse({ date: ecb.date, usdPer });
}

const fetchEcbXml = (): Promise<string> => fetchText(ECB_DAILY_URL, FX_SOURCE, { accept: "application/xml" });

export function loadFxRates(cache: Cache, fetchXml: () => Promise<string> = fetchEcbXml): Promise<CacheResult<FxRates>> {
  return cache.cached(CACHE_KEY, FX_TTL_MS, FxRatesSchema, async () => toUsdRates(parseEcbRates(await fetchXml())));
}
