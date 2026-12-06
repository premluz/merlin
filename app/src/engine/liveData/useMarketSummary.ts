import type { MarketSummary } from "../../contracts/marketSummary";
import { useSynthesisSettingsStore, validModel } from "../stores/synthesisSettingsStore";
import { fetchMarketSummary, marketSummaryPath } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";
import { withRemoteSummaryIcons } from "./sourceIcons";

// Module-level: the summary pane and the sentiment card share one entry per
// provider+model, so a model run is paid for once per gateway TTL.
const summaryCache = createRemoteCache<MarketSummary>();

/** `model` null means the model name typed in Settings is invalid, and nothing is fetched. */
export function useMarketSummary() {
  const provider = useSynthesisSettingsStore((state) => state.provider);
  const model = validModel(useSynthesisSettingsStore((state) => state.models[state.provider]));
  const key = model === null ? null : marketSummaryPath(provider, model);
  const { remote, retry } = useRemoteData(
    key,
    (signal) => (key === null ? Promise.resolve(null) : fetchMarketSummary(key, signal).then(withRemoteSummaryIcons)),
    summaryCache,
  );
  return { remote, retry, model };
}
