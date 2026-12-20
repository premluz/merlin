import type { MarketAsset } from "../assetDiscovery";

// Stable CoinGecko / universe IDs keep classification invariant across live
// and demo modes (live rows have generic type "Cryptocurrency").
const STABLECOIN_IDS: ReadonlySet<string> = new Set([
  "tether",
  "usd-coin",
  "solent-stablecoin",
  "dai",
  "usds",
  "ethena-usde",
  "first-digital-usd",
  "paypal-usd",
  "true-usd",
  "frax",
]);

const CRYPTO_SECTOR_BY_ID: Readonly<Record<string, string>> = {
  bitcoin: "Layer 1",
  "bitcoin-cash": "Payments",
  litecoin: "Payments",
  ripple: "Payments",
  stellar: "Payments",
  ethereum: "Smart Contracts",
  solana: "Smart Contracts",
  tron: "Smart Contracts",
  cardano: "Smart Contracts",
  near: "Smart Contracts",
  "avalanche-2": "Smart Contracts",
  sui: "Smart Contracts",
  "hedera-hashgraph": "Smart Contracts",
  polkadot: "Smart Contracts",
  aptos: "Smart Contracts",
  toncoin: "Smart Contracts",
  binancecoin: "DeFi & Exchanges",
  hyperliquid: "DeFi & Exchanges",
  uniswap: "DeFi & Exchanges",
  aave: "DeFi & Exchanges",
  "zenith-protocol": "DeFi & Exchanges",
  chainlink: "AI & Infra",
  bittensor: "AI & Infra",
  "quant-network": "AI & Infra",
  "render-token": "AI & Infra",
  "internet-computer": "AI & Infra",
  filecoin: "AI & Infra",
  zcash: "Privacy",
  monero: "Privacy",
  dogecoin: "Memecoins",
  "shiba-inu": "Memecoins",
  pepe: "Memecoins",
  bonk: "Memecoins",
};

export function isStablecoin(asset: MarketAsset): boolean {
  if (STABLECOIN_IDS.has(asset.id)) return true;
  const symbol = asset.symbol?.toUpperCase();
  if (symbol === "USDT" || symbol === "USDC" || symbol === "DAI" || symbol === "USDE") return true;
  return asset.type.toLowerCase().includes("stablecoin");
}

/**
 * Classifies a crypto asset into a coherent crypto sector for Market Pulse's
 * right rail and filtering. Stablecoins return undefined so 0.00% pegs never
 * dilute directional sector performance.
 */
export function cryptoSectorOf(asset: MarketAsset): string | undefined {
  if (asset.category !== "crypto" || isStablecoin(asset)) return undefined;
  const byId = CRYPTO_SECTOR_BY_ID[asset.id];
  if (byId !== undefined) return byId;
  const lower = asset.type.toLowerCase();
  if (lower.includes("defi") || lower.includes("exchange")) return "DeFi & Exchanges";
  if (lower.includes("smart-contract") || lower.includes("layer-1")) return "Smart Contracts";
  if (lower.includes("payment")) return "Payments";
  if (lower.includes("ai") || lower.includes("oracle") || lower.includes("interoperability")) return "AI & Infra";
  if (lower.includes("privacy")) return "Privacy";
  if (lower.includes("meme")) return "Memecoins";
  return "Digital Assets";
}
