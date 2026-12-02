import type { MockSeed } from "./mockAssetBuilder";

// Discover's filler rows, by category (split out of assetDiscoveryMock.ts
// when the real-name equity and crypto rows pushed it past the 200-line
// budget). The tokenized-RWA rows are fictional: no real issuer stands
// behind them. The equity and crypto rows are real assets (2026-12-02):
// their ids match the live gateway's, so they share AssetLogo's real marks.
// Crypto figures are CoinGecko's /coins/markets snapshot of 2026-12-02;
// equity prices match sample-portfolio.prices.json where it lists the
// ticker, and market cap is price times shares outstanding. Volume is the
// day's dollar volume, the unit the crypto rows use. Prices are static:
// the demo never claims to be live.

// A stablecoin's mock history barely moves; every other price swings by
// mockSparkline's default share of its price.
const STABLECOIN_SWING = 0.001;

export const MOCK_SEEDS: Record<string, MockSeed[]> = {
  "covered-bond": [
    { name: "Ostrand Kreditbank 2030", type: "Tokenized Covered Bond", yield: 4.9, creditRating: "AA", outstanding: "€120M" },
    { name: "Solberg Sparbank 2032", type: "Tokenized Covered Bond", yield: 5.1, creditRating: "A+", outstanding: "€95M" },
    { name: "Kesteren Hypotheek Note", type: "Tokenized Covered Bond", yield: 4.6, creditRating: "AA-", outstanding: "€140M" },
    { name: "Alderney Finance 2029", type: "Tokenized Covered Bond", yield: 5.3, creditRating: "A", outstanding: "€75M" },
    { name: "Tallvik Bank Covered Bond", type: "Tokenized Covered Bond", yield: 4.8, creditRating: "AA+", outstanding: "€165M" },
    { name: "Rosmoor Credit Union 2031", type: "Tokenized Covered Bond", yield: 5.0, creditRating: "A", outstanding: "€88M" },
    { name: "Brannigan Savings Bond", type: "Tokenized Covered Bond", yield: 5.4, creditRating: "A-", outstanding: "€62M" },
    { name: "Halvard Bank 2033", type: "Tokenized Covered Bond", yield: 4.7, creditRating: "AA", outstanding: "€125M" },
    { name: "Cresthaven Bank Note", type: "Tokenized Covered Bond", yield: 5.2, creditRating: "A+", outstanding: "€92M" },
    { name: "Winterholt Finance 2030", type: "Tokenized Covered Bond", yield: 4.5, creditRating: "AA-", outstanding: "€150M" },
    { name: "Larkspur Bank Covered Bond", type: "Tokenized Covered Bond", yield: 5.6, creditRating: "A", outstanding: "€70M" },
  ],
  "real-estate": [
    { name: "Munich Logistics Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.8, distributionFrequency: "Quarterly", outstanding: "€108M" },
    { name: "Lyon Retail Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.3, distributionFrequency: "Quarterly", outstanding: "€85M" },
    { name: "Rotterdam Office Portfolio", type: "Tokenized Real Estate Portfolio", yield: 7.0, distributionFrequency: "Semi-annual", outstanding: "€125M" },
    { name: "Warsaw Residential Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.5, distributionFrequency: "Quarterly", outstanding: "€92M" },
    { name: "Milan Mixed-Use Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.9, distributionFrequency: "Annual", outstanding: "€78M" },
    { name: "Vienna Office Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.1, distributionFrequency: "Quarterly", outstanding: "€110M" },
    { name: "Copenhagen Logistics Note", type: "Tokenized Real Estate Portfolio", yield: 6.6, distributionFrequency: "Semi-annual", outstanding: "€98M" },
    { name: "Lisbon Residential Portfolio", type: "Tokenized Real Estate Portfolio", yield: 7.3, distributionFrequency: "Quarterly", outstanding: "€65M" },
    { name: "Brussels Retail Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.4, distributionFrequency: "Quarterly", outstanding: "€88M" },
    { name: "Prague Mixed-Use Portfolio", type: "Tokenized Real Estate Portfolio", yield: 6.7, distributionFrequency: "Annual", outstanding: "€72M" },
    { name: "Zurich Office Portfolio", type: "Tokenized Real Estate Portfolio", yield: 5.9, distributionFrequency: "Semi-annual", outstanding: "€135M" },
  ],
  "credit-fund": [
    { name: "Meridian Credit Fund", type: "Tokenized Diversified Credit Fund", yield: 8.2, creditRating: "BB+", outstanding: "€145M" },
    { name: "Northbridge Yield Partners", type: "Tokenized Diversified Credit Fund", yield: 7.8, creditRating: "BB", outstanding: "€120M" },
    { name: "Ashcombe Credit Fund", type: "Tokenized Diversified Credit Fund", yield: 8.6, creditRating: "B+", outstanding: "€95M" },
    { name: "Ravenswood Yield Fund", type: "Tokenized Diversified Credit Fund", yield: 9.4, creditRating: "B", outstanding: "€68M" },
    { name: "Old Harbor Credit Partners", type: "Tokenized Diversified Credit Fund", yield: 7.5, creditRating: "BB+", outstanding: "€110M" },
    { name: "Silverline Yield Fund", type: "Tokenized Diversified Credit Fund", yield: 8.9, creditRating: "BB", outstanding: "€82M" },
    { name: "Amberfield Credit Fund", type: "Tokenized Diversified Credit Fund", yield: 8.1, creditRating: "BB-", outstanding: "€125M" },
    { name: "Thornbury Yield Partners", type: "Tokenized Diversified Credit Fund", yield: 7.9, creditRating: "BB+", outstanding: "€105M" },
    { name: "Westgate Credit Fund", type: "Tokenized Diversified Credit Fund", yield: 8.4, creditRating: "BB", outstanding: "€92M" },
    { name: "Ironwood Yield Fund", type: "Tokenized Diversified Credit Fund", yield: 9.0, creditRating: "B+", outstanding: "€75M" },
    { name: "Cobalt Credit Partners", type: "Tokenized Diversified Credit Fund", yield: 7.6, creditRating: "BB-", outstanding: "€115M" },
  ],
  commodities: [
    { name: "Gold Royalty Note", type: "Tokenized Commodity Royalty Note", price: 2045.50, volume: 2180000, outstanding: "€88M" },
    { name: "Silver Streaming Note", type: "Tokenized Commodity Royalty Note", price: 28.35, volume: 18200000, outstanding: "€62M" },
    { name: "Lithium Supply Note", type: "Tokenized Commodity Royalty Note", price: 145.20, volume: 420000, outstanding: "€75M" },
    { name: "Cobalt Royalty Certificate", type: "Tokenized Commodity Royalty Note", price: 22.80, volume: 8900000, outstanding: "€58M" },
    { name: "Nickel Forward Note", type: "Tokenized Commodity Royalty Note", price: 8.45, volume: 95000000, outstanding: "€92M" },
    { name: "Platinum Allocation Note", type: "Tokenized Commodity Royalty Note", price: 1085.00, volume: 380000, outstanding: "€70M" },
    { name: "Rare Earth Royalty Note", type: "Tokenized Commodity Royalty Note", price: 68.50, volume: 650000, outstanding: "€48M" },
    { name: "Uranium Supply Note", type: "Tokenized Commodity Royalty Note", price: 78.25, volume: 2100000, outstanding: "€65M" },
    { name: "Palladium Note", type: "Tokenized Commodity Royalty Note", price: 975.00, volume: 520000, outstanding: "€55M" },
    { name: "Timber Royalty Note", type: "Tokenized Commodity Royalty Note", price: 385.00, volume: 1200000, outstanding: "€42M" },
    { name: "Agricultural Commodities Basket", type: "Tokenized Commodity Royalty Note", price: 412.80, volume: 3200000, outstanding: "€78M" },
  ],
  crypto: [
    { id: "bitcoin", symbol: "BTC", name: "Bitcoin", type: "Layer-1 Blockchain", price: 59433, marketCap: 1195797013486, volume: 25135929762, circulatingSupply: 20119925 },
    { id: "ethereum", symbol: "ETH", name: "Ethereum", type: "Smart-Contract Platform", price: 1666.3, marketCap: 203741341483, volume: 8485052989, circulatingSupply: 122271470 },
    { id: "tether", symbol: "USDT", name: "Tether", type: "Stablecoin", price: 0.999056, marketCap: 173240941872, volume: 38092879337, circulatingSupply: 173404691142, swingRatio: STABLECOIN_SWING },
    { id: "binancecoin", symbol: "BNB", name: "BNB", type: "Exchange Token", price: 563.45, marketCap: 74098386258, volume: 772230384, circulatingSupply: 131509516 },
    { id: "ripple", symbol: "XRP", name: "XRP", type: "Payments Network", price: 0.933701, marketCap: 59305540335, volume: 1645210077, circulatingSupply: 63516606953 },
    { id: "solana", symbol: "SOL", name: "Solana", type: "Smart-Contract Platform", price: 72.01, marketCap: 42674733822, volume: 2245213271, circulatingSupply: 592650425 },
    { id: "tron", symbol: "TRX", name: "TRON", type: "Smart-Contract Platform", price: 0.291056, marketCap: 27670268957, volume: 299622041, circulatingSupply: 95068684553 },
    { id: "hyperliquid", symbol: "HYPE", name: "Hyperliquid", type: "Perpetuals Exchange Token", price: 66.01, marketCap: 15685671828, volume: 693468896, circulatingSupply: 237630841 },
    { id: "dogecoin", symbol: "DOGE", name: "Dogecoin", type: "Memecoin", price: 0.058685, marketCap: 9212551512, volume: 338069592, circulatingSupply: 156984062859 },
    { id: "chainlink", symbol: "LINK", name: "Chainlink", type: "Oracle Network", price: 8.93, marketCap: 6851095430, volume: 254888423, circulatingSupply: 766849970 },
    { id: "cardano", symbol: "ADA", name: "Cardano", type: "Smart-Contract Platform", price: 0.146347, marketCap: 5501370129, volume: 216656202, circulatingSupply: 37591229825 },
    { id: "litecoin", symbol: "LTC", name: "Litecoin", type: "Payments Network", price: 42.42, marketCap: 3304353045, volume: 194619818, circulatingSupply: 77890331 },
  ],
  equity: [
    { id: "us-aapl", symbol: "AAPL", name: "Apple Inc.", type: "Equity — Consumer Electronics", price: 268.15, marketCap: 3970000000000, volume: 13400000000 },
    { id: "us-nvda", symbol: "NVDA", name: "NVIDIA Corporation", type: "Equity — Semiconductors", price: 171.3, marketCap: 4160000000000, volume: 30800000000 },
    { id: "us-amzn", symbol: "AMZN", name: "Amazon.com, Inc.", type: "Equity — E-Commerce & Cloud", price: 244.8, marketCap: 2620000000000, volume: 10300000000 },
    { id: "us-googl", symbol: "GOOGL", name: "Alphabet Inc.", type: "Equity — Internet Services", price: 291.35, marketCap: 3530000000000, volume: 8700000000 },
    { id: "us-meta", symbol: "META", name: "Meta Platforms, Inc.", type: "Equity — Internet Services", price: 640.2, marketCap: 1610000000000, volume: 7700000000 },
    { id: "us-tsla", symbol: "TSLA", name: "Tesla, Inc.", type: "Equity — Automobiles", price: 395.4, marketCap: 1270000000000, volume: 37500000000 },
    { id: "us-avgo", symbol: "AVGO", name: "Broadcom Inc.", type: "Equity — Semiconductors", price: 352.1, marketCap: 1660000000000, volume: 7700000000 },
    { id: "us-jpm", symbol: "JPM", name: "JPMorgan Chase & Co.", type: "Equity — Banks", price: 301.75, marketCap: 830000000000, volume: 2700000000 },
    { id: "us-v", symbol: "V", name: "Visa Inc.", type: "Equity — Payments", price: 338.6, marketCap: 657000000000, volume: 2200000000 },
    { id: "us-xom", symbol: "XOM", name: "Exxon Mobil Corporation", type: "Equity — Oil & Gas", price: 118.9, marketCap: 506000000000, volume: 1800000000 },
    { id: "us-cost", symbol: "COST", name: "Costco Wholesale Corporation", type: "Equity — Retail & Consumer", price: 1012.6, marketCap: 449000000000, volume: 2100000000 },
    { id: "us-nflx", symbol: "NFLX", name: "Netflix, Inc.", type: "Equity — Streaming Media", price: 108.2, marketCap: 458000000000, volume: 4300000000 },
  ],
};
