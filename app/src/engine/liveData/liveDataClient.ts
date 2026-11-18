import { z } from "zod";
import { LiveAssetSummarySchema, type LiveAssetSummary } from "../../contracts/liveData";
import { failed, ready, type RemoteData } from "../../contracts/remoteData";
import { TradableAssetSchema, type TradableAsset } from "../../contracts/tradableAsset";
import { fetchGateway } from "./fetchGateway";
import { requestGatewayJson } from "./gatewayRequest";

export const LIVE_ASSET_CLASS = "crypto";
const NO_ASSETS_REASON = "The gateway returned no assets for this request.";
const HealthSchema = z.object({ ok: z.boolean(), sources: z.record(z.string(), z.string()) });
export type GatewayHealth = z.infer<typeof HealthSchema>;

export function liveAssetsPath(limit: number): string {
  return `/assets?class=${LIVE_ASSET_CLASS}&limit=${limit}`;
}

export function liveAssetPath(id: string): string {
  return `/asset/${encodeURIComponent(id)}`;
}

export function fetchLiveAssets(limit: number, signal: AbortSignal): Promise<RemoteData<LiveAssetSummary[]> | null> {
  return fetchGateway(liveAssetsPath(limit), z.array(LiveAssetSummarySchema), signal, NO_ASSETS_REASON);
}

export function fetchLiveAsset(id: string, signal: AbortSignal): Promise<RemoteData<TradableAsset> | null> {
  return fetchGateway(liveAssetPath(id), TradableAssetSchema, signal, NO_ASSETS_REASON);
}

// Health is a bare object, not an enveloped payload, so it skips fetchGateway.
export async function fetchGatewayHealth(signal: AbortSignal): Promise<RemoteData<GatewayHealth> | null> {
  const result = await requestGatewayJson("/health", signal);
  if (result === null) return null;
  if (!result.ok) return result.error;
  const parsed = HealthSchema.safeParse(result.json);
  if (!parsed.success) {
    console.error("gateway: /health response failed validation", parsed.error.issues);
    return failed("invalid-response", "Gateway health response did not match the expected shape", false);
  }
  return ready(parsed.data, new Date().toISOString());
}
