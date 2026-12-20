import type { MockSeed } from "./mockAssetBuilder";

// Real-asset demo snapshot captured 2026-12-16 from the live CoinGecko and
// Finnhub gateway feeds (/data/assets, /data/fundamentals). Every row
// carries its live id, ticker, real name, and matching real brand mark in
// app/public/logos/assets/. Static snapshot: demo never claims to be live.

// Stablecoins and tokenized treasury funds barely move; other assets use
// mockSparkline's default swing.
const STABLECOIN_SWING = 0.001;

export const MOCK_SEEDS: Record<string, MockSeed[]> = {
  "covered-bond": [],
  "real-estate": [],
  "credit-fund": [
    { id: "blackrock-usd-institutional-digital-liquidity-fund", symbol: "BUIDL", name: "BlackRock USD Institutional Digital Liquidity Fund", type: "Tokenized Treasury Fund", yield: 4.5, creditRating: "AAA", outstanding: "$2.27B" },
    { id: "ondo-us-dollar-yield", symbol: "USDY", name: "Ondo US Dollar Yield", type: "Tokenized Treasury Yield", yield: 4.9, creditRating: "AA+", outstanding: "$2.37B" },
    { id: "hashnote-usyc", symbol: "USYC", name: "Circle USYC", type: "Tokenized Treasury Fund", yield: 4.6, creditRating: "AAA", outstanding: "$2.52B" },
    { id: "figure-heloc", symbol: "FIGR_HELOC", name: "Figure Heloc", type: "Tokenized Credit Facility", yield: 8.4, creditRating: "A", outstanding: "$28.3B" },
  ],
  commodities: [
    { id: "tether-gold", symbol: "XAUT", name: "Tether Gold", type: "Tokenized Gold", price: 3625.92, marketCap: 2933349143, volume: 0, circulatingSupply: 0 },
    { id: "pax-gold", symbol: "PAXG", name: "PAX Gold", type: "Tokenized Gold", price: 3623.85, marketCap: 1580337576, volume: 0, circulatingSupply: 0 },
  ],
  crypto: [
    { id: "bitcoin", symbol: "BTC", name: "Bitcoin", type: "Layer-1 Blockchain", price: 43766, marketCap: 880768693269, volume: 0, circulatingSupply: 0 },
    { id: "ethereum", symbol: "ETH", name: "Ethereum", type: "Smart-Contract Platform", price: 1349.92, marketCap: 165106431303, volume: 0, circulatingSupply: 0 },
    { id: "tether", symbol: "USDT", name: "Tether", type: "Stablecoin", price: 0.999073, marketCap: 171565463315, volume: 0, circulatingSupply: 0, swingRatio: STABLECOIN_SWING },
    { id: "usd-coin", symbol: "USDC", name: "USDC", type: "Stablecoin", price: 0.999563, marketCap: 69079962979, volume: 0, circulatingSupply: 0, swingRatio: STABLECOIN_SWING },
    { id: "binancecoin", symbol: "BNB", name: "BNB", type: "Exchange Token", price: 426.2, marketCap: 56048669311, volume: 0, circulatingSupply: 0 },
    { id: "ripple", symbol: "XRP", name: "XRP", type: "Payments Network", price: 0.730999, marketCap: 46598690162, volume: 0, circulatingSupply: 0 },
    { id: "solana", symbol: "SOL", name: "Solana", type: "Smart-Contract Platform", price: 53.75, marketCap: 32016117369, volume: 0, circulatingSupply: 0 },
    { id: "tron", symbol: "TRX", name: "TRON", type: "Smart-Contract Platform", price: 0.279293, marketCap: 26558111864, volume: 0, circulatingSupply: 0 },
    { id: "hyperliquid", symbol: "HYPE", name: "Hyperliquid", type: "Perpetuals Exchange Token", price: 63.26, marketCap: 15027165347, volume: 0, circulatingSupply: 0 },
    { id: "zcash", symbol: "ZEC", name: "Zcash", type: "Privacy Coin", price: 631.47, marketCap: 10797441263, volume: 0, circulatingSupply: 0 },
    { id: "dogecoin", symbol: "DOGE", name: "Dogecoin", type: "Memecoin", price: 0.043577, marketCap: 6849532171, volume: 0, circulatingSupply: 0 },
    { id: "monero", symbol: "XMR", name: "Monero", type: "Privacy Coin", price: 351.69, marketCap: 6627592850, volume: 0, circulatingSupply: 0 },
    { id: "chainlink", symbol: "LINK", name: "Chainlink", type: "Oracle Network", price: 6.87, marketCap: 5271020702, volume: 0, circulatingSupply: 0 },
    { id: "cardano", symbol: "ADA", name: "Cardano", type: "Smart-Contract Platform", price: 0.119381, marketCap: 4489844240, volume: 0, circulatingSupply: 0 },
    { id: "stellar", symbol: "XLM", name: "Stellar", type: "Payments Network", price: 0.112997, marketCap: 4025585045, volume: 0, circulatingSupply: 0 },
    { id: "bitcoin-cash", symbol: "BCH", name: "Bitcoin Cash", type: "Payments Network", price: 174.77, marketCap: 3518368812, volume: 0, circulatingSupply: 0 },
    { id: "litecoin", symbol: "LTC", name: "Litecoin", type: "Payments Network", price: 40.87, marketCap: 3185757796, volume: 0, circulatingSupply: 0 },
    { id: "near", symbol: "NEAR", name: "NEAR Protocol", type: "Smart-Contract Platform", price: 2.19, marketCap: 2878379172, volume: 0, circulatingSupply: 0 },
    { id: "avalanche-2", symbol: "AVAX", name: "Avalanche", type: "Smart-Contract Platform", price: 5.57, marketCap: 2491084466, volume: 0, circulatingSupply: 0 },
    { id: "uniswap", symbol: "UNI", name: "Uniswap", type: "DeFi Exchange Token", price: 3.79, marketCap: 2294615219, volume: 0, circulatingSupply: 0 },
    { id: "sui", symbol: "SUI", name: "Sui", type: "Smart-Contract Platform", price: 0.526021, marketCap: 2188056516, volume: 0, circulatingSupply: 0 },
    { id: "hedera-hashgraph", symbol: "HBAR", name: "Hedera", type: "Enterprise DLT", price: 0.044321, marketCap: 1965620787, volume: 0, circulatingSupply: 0 },
    { id: "bittensor", symbol: "TAO", name: "Bittensor", type: "AI Network Token", price: 150.25, marketCap: 1762882458, volume: 0, circulatingSupply: 0 },
    { id: "quant-network", symbol: "QNT", name: "Quant", type: "Interoperability Token", price: 110.93, marketCap: 1614774135, volume: 0, circulatingSupply: 0 },
  ],
  equity: [
    { id: "us-aapl", symbol: "AAPL", name: "Apple Inc.", type: "Equity — Technology", price: 327.24, marketCap: 4761905472207, volume: 11959273771 },
    { id: "us-nvda", symbol: "NVDA", name: "NVIDIA Corporation", type: "Equity — Semiconductors", price: 122.86, marketCap: 2861280063572, volume: 32490995358 },
    { id: "us-amzn", symbol: "AMZN", name: "Amazon.com Inc", type: "Equity — Retail", price: 249.54, marketCap: 2712691840549, volume: 9634744391 },
    { id: "us-googl", symbol: "GOOGL", name: "Alphabet Inc.", type: "Equity — Media", price: 265.93, marketCap: 3228035580000, volume: 8973730730 },
    { id: "us-meta", symbol: "META", name: "Meta Platforms, Inc.", type: "Equity — Media", price: 676.07, marketCap: 1681290903381, volume: 10129482442 },
    { id: "us-tsla", symbol: "TSLA", name: "Tesla Inc", type: "Equity — Automobiles", price: 366.66, marketCap: 1447420974420, volume: 13811821871 },
    { id: "us-avgo", symbol: "AVGO", name: "Broadcom Inc", type: "Equity — Semiconductors", price: 362.35, marketCap: 1670531754059, volume: 11830948534 },
    { id: "us-jpm", symbol: "JPM", name: "JPMorgan Chase & Co.", type: "Equity — Banking", price: 291.18, marketCap: 771215579891, volume: 2279386158 },
    { id: "us-v", symbol: "V", name: "Visa Inc.", type: "Equity — Financial Services", price: 419.26, marketCap: 768738890000, volume: 2348728061 },
    { id: "us-xom", symbol: "XOM", name: "Exxonmobil Holdings Corp", type: "Equity — Energy", price: 146.54, marketCap: 763792750000, volume: 1743600328 },
    { id: "us-unh", symbol: "UNH", name: "UnitedHealth Group Incorporated", type: "Equity — Health Care", price: 339.46, marketCap: 365294176644, volume: 2226148129 },
    { id: "us-jnj", symbol: "JNJ", name: "Johnson & Johnson", type: "Equity — Pharmaceuticals", price: 254.45, marketCap: 615477045364, volume: 1932756399 },
    { id: "us-pg", symbol: "PG", name: "The Procter & Gamble Company", type: "Equity — Consumer products", price: 173.19, marketCap: 398287868440, volume: 1416344356 },
    { id: "us-ma", symbol: "MA", name: "Mastercard Incorporated", type: "Equity — Financial Services", price: 643.05, marketCap: 557448189668, volume: 1584481630 },
    { id: "us-cost", symbol: "COST", name: "Costco Wholesale Corp", type: "Equity — Retail", price: 1013.74, marketCap: 449042310006, volume: 2465618428 },
    { id: "us-hd", symbol: "HD", name: "The Home Depot, Inc.", type: "Equity — Retail", price: 329.53, marketCap: 329630511681, volume: 1261513337 },
    { id: "us-nflx", symbol: "NFLX", name: "Netflix, Inc.", type: "Equity — Media", price: 59.69, marketCap: 240507523269, volume: 2241175655 },
  ],
};
