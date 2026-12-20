import type { LiveFundamentals } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";
import { isStablecoin } from "./cryptoSectors";
import { shortAssetName } from "./marketBenchmarks";
import { sectorChanges } from "./marketMovers";

export type SignalTone = "up" | "down" | "neutral";

export interface MarketSignalCallout {
  id: string;
  kind: "Volume spike" | "Outlier move" | "Sector split" | "Breadth skew";
  subject: string;
  metric: string;
  tone: SignalTone;
  query: string;
}

const MIN_VOLUME_RATIO = 1.4;
const MIN_OUTLIER_Z = 1.5;
const MIN_OUTLIER_MOVE = 1.0;
const MIN_SECTOR_SPREAD = 0.4;
const MAX_SIGNALS = 4;

function signedPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function volumeSpikeSignal(assets: readonly MarketAsset[], fundamentals: readonly LiveFundamentals[]): MarketSignalCallout | null {
  const avgVolById = new Map(fundamentals.flatMap((row) => (row.avgVolume && row.avgVolume > 0 ? [[row.id, row.avgVolume] as const] : [])));
  let best: { asset: MarketAsset; ratio: number } | null = null;
  for (const asset of assets) {
    const avgVol = avgVolById.get(asset.id);
    if (avgVol === undefined || asset.volume === undefined || asset.volume <= 0) continue;
    // Compare share volume directly when price is available to convert dollar turnover.
    const shareVol = asset.price && asset.price > 0 ? asset.volume / asset.price : asset.volume;
    const ratio = shareVol / avgVol;
    if (ratio >= MIN_VOLUME_RATIO && (best === null || ratio > best.ratio)) {
      best = { asset, ratio };
    }
  }
  if (best === null) return null;
  const label = best.asset.symbol ?? shortAssetName(best.asset.name);
  const delta = best.asset.delta24hPercent;
  return {
    id: `sig-vol-${best.asset.id}`,
    kind: "Volume spike",
    subject: `${label} · ${shortAssetName(best.asset.name)}`,
    metric: `${best.ratio.toFixed(1)}× avg${delta === undefined ? "" : ` (${signedPct(delta)})`}`,
    tone: delta === undefined || delta === 0 ? "neutral" : delta > 0 ? "up" : "down",
    query: `Why is ${label} seeing unusual volume today?`,
  };
}

function outlierMoveSignal(assets: readonly MarketAsset[]): MarketSignalCallout | null {
  const moving = assets.filter((item) => !isStablecoin(item) && item.delta24hPercent !== undefined);
  if (moving.length < 3) return null;
  const values = moving.map((item) => item.delta24hPercent ?? 0);
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  if (std === 0) return null;
  let best: { asset: MarketAsset; z: number; delta: number } | null = null;
  for (const asset of moving) {
    const delta = asset.delta24hPercent ?? 0;
    const z = Math.abs(delta - mean) / std;
    if (z >= MIN_OUTLIER_Z && Math.abs(delta) >= MIN_OUTLIER_MOVE && (best === null || z > best.z)) {
      best = { asset, z, delta };
    }
  }
  if (best === null) return null;
  const label = best.asset.symbol ?? shortAssetName(best.asset.name);
  return {
    id: `sig-outlier-${best.asset.id}`,
    kind: "Outlier move",
    subject: `${label} · ${shortAssetName(best.asset.name)}`,
    metric: `${signedPct(best.delta)} (${best.z.toFixed(1)}σ)`,
    tone: best.delta > 0 ? "up" : "down",
    query: `What is driving today's ${signedPct(best.delta)} move in ${label}?`,
  };
}

function sectorSplitSignal(assets: readonly MarketAsset[], fundamentals: readonly LiveFundamentals[]): MarketSignalCallout | null {
  const sectors = sectorChanges(assets, fundamentals);
  if (sectors.length < 2) return null;
  const lead = sectors[0];
  const lag = sectors[sectors.length - 1];
  if (lead === undefined || lag === undefined) return null;
  const spread = lead.averagePercent - lag.averagePercent;
  if (spread < MIN_SECTOR_SPREAD) return null;
  return {
    id: "sig-sector-split",
    kind: "Sector split",
    subject: `${lead.sector} vs ${lag.sector}`,
    metric: `${signedPct(lead.averagePercent)} / ${signedPct(lag.averagePercent)}`,
    tone: lead.averagePercent > Math.abs(lag.averagePercent) ? "up" : "down",
    query: `Why is ${lead.sector} outperforming ${lag.sector} today?`,
  };
}

function breadthSkewSignal(assets: readonly MarketAsset[]): MarketSignalCallout | null {
  const moving = assets.filter((item) => !isStablecoin(item) && item.delta24hPercent !== undefined && item.delta24hPercent !== 0);
  if (moving.length < 4) return null;
  const advancers = moving.filter((item) => (item.delta24hPercent ?? 0) > 0).length;
  const breadthPct = Math.round((advancers / moving.length) * 100);
  const weightSum = moving.reduce((sum, item) => sum + (item.marketCap ?? 1), 0);
  const capDelta =
    weightSum > 0
      ? moving.reduce((sum, item) => sum + (item.delta24hPercent ?? 0) * (item.marketCap ?? 1), 0) / weightSum
      : 0;
  const divergent = (capDelta > 0.1 && breadthPct < 45) || (capDelta < -0.1 && breadthPct > 55);
  const subject = divergent
    ? capDelta > 0
      ? "Megacaps lift narrow tape"
      : "Broad gains lag megacaps"
    : breadthPct >= 60
      ? "Broad risk-on advance"
      : breadthPct <= 40
        ? "Broad defensive pullback"
        : "Mixed tape leadership";
  return {
    id: "sig-breadth",
    kind: "Breadth skew",
    subject,
    metric: `${breadthPct}% up · cap ${signedPct(capDelta)}`,
    tone: capDelta > 0.1 ? "up" : capDelta < -0.1 ? "down" : "neutral",
    query: "Explain today's market breadth and what is driving leadership",
  };
}

export function detectMarketSignals(
  assets: readonly MarketAsset[],
  fundamentals: readonly LiveFundamentals[],
): MarketSignalCallout[] {
  return [
    outlierMoveSignal(assets),
    volumeSpikeSignal(assets, fundamentals),
    sectorSplitSignal(assets, fundamentals),
    breadthSkewSignal(assets),
  ]
    .flatMap((item) => item ?? [])
    .slice(0, MAX_SIGNALS);
}
