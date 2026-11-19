import { EQUITY_UNIVERSE } from "./equityUniverse.ts";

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

// Plan blocks about the market as a whole (movers, market headlines, a market
// analysis) target this instead of an entity id (Phase 28).
export const MARKET_TARGET = "market";
