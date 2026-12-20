// Real brand marks for demo assets, served from app/public/logos/assets/.
// Equities came from Finnhub's logo CDN (South Bow from its site favicon),
// crypto and tokenized RWA coins from CoinGecko's image CDN. Keyed by entity
// id: `us-<ticker>` matches the gateway's equity ids and coin ids match
// CoinGecko's, so a demo asset and its live counterpart share one id. Listed
// by hand because public/ is outside Vite's module graph.
const EQUITY_TICKERS = [
  'aapl', 'amzn', 'avgo', 'cost', 'fcx', 'googl', 'hd', 'jnj', 'jpm', 'lly', 'ma', 'meta', 'msft',
  'nee', 'nflx', 'nvda', 'pg', 'tsla', 'unh', 'ups', 'v', 'vmc', 'wmt', 'xom',
] as const;

const COIN_IDS = [
  'avalanche-2', 'binancecoin', 'bitcoin', 'bitcoin-cash', 'bittensor', 'cardano', 'chainlink',
  'dogecoin', 'ethereum', 'hedera-hashgraph', 'hyperliquid', 'litecoin', 'monero', 'near',
  'pax-gold', 'quant-network', 'ripple', 'solana', 'stellar', 'sui', 'tether', 'tether-gold',
  'tron', 'uniswap', 'usd-coin', 'zcash',
] as const;

const ALIASED_LOGO_FILES: ReadonlyArray<readonly [string, string]> = [
  ['south-bow-corp', 'sobo.png'],
  ['blackrock-usd-institutional-digital-liquidity-fund', 'buidl.png'],
  ['ondo-us-dollar-yield', 'usdy.png'],
  ['hashnote-usyc', 'usyc.png'],
  ['figure-heloc', 'figr-heloc.png'],
];

export const REAL_LOGO_FILES: ReadonlyMap<string, string> = new Map([
  ...EQUITY_TICKERS.map((ticker) => [`us-${ticker}`, `${ticker}.png`] as const),
  ...COIN_IDS.map((id) => [id, `${id}.png`] as const),
  ...ALIASED_LOGO_FILES,
]);
