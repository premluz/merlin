// Real brand marks for the demo assets that are real (2026-12-02), served
// from app/public/logos/assets/. Equities came from Finnhub's logo CDN
// (South Bow from its site favicon), crypto from CoinGecko's image CDN, all
// resized to 128px. Keyed by entity id: `us-<ticker>` matches the gateway's
// equity ids and the coin ids are CoinGecko's, so a demo asset and its live
// counterpart share one id. Listed by hand for the same reason as
// LOGO_FILES in AssetLogo.tsx: public/ is outside the module graph.
const EQUITY_TICKERS = [
  'aapl', 'amzn', 'avgo', 'cost', 'fcx', 'googl', 'hd', 'jnj', 'jpm', 'lly', 'ma', 'meta', 'msft',
  'nee', 'nflx', 'nvda', 'pg', 'tsla', 'unh', 'ups', 'v', 'vmc', 'wmt', 'xom',
] as const;

const COIN_IDS = [
  'bitcoin', 'ethereum', 'tether', 'binancecoin', 'ripple', 'solana', 'tron', 'hyperliquid', 'dogecoin',
  'chainlink', 'cardano', 'litecoin',
] as const;

export const REAL_LOGO_FILES: ReadonlyMap<string, string> = new Map([
  ...EQUITY_TICKERS.map((ticker) => [`us-${ticker}`, `${ticker}.png`] as const),
  ...COIN_IDS.map((id) => [id, `${id}.png`] as const),
  ['south-bow-corp', 'sobo.png'],
]);
