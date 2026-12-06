import type { AssetSynthesis, SynthesisProvider } from "../../contracts/synthesis";
import { useSynthesisSettingsStore, validModel } from "../stores/synthesisSettingsStore";
import { fetchAssetSynthesis, synthesisPath } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";
import { resolveLiveSampleAsset } from "./useLiveAsset";
import { withRemoteSynthesisIcons } from "./sourceIcons";

// Module-level: both detail panels and later revisits share one entry per
// asset+model, so a model run is paid for once per gateway TTL.
const synthesisCache = createRemoteCache<AssetSynthesis>();

/** The demo fixture's synthesis, rendered under the skeleton mask while the model writes. */
export function synthesisSample(): AssetSynthesis {
  const sample = resolveLiveSampleAsset();
  if (sample.aiRationale === undefined) throw new Error(`synthesis skeleton sample "${sample.id}" has no aiRationale`);
  return { aiRationale: sample.aiRationale, keyIssues: sample.keyIssues ?? [], provider: "ollama", model: "sample" };
}

/** `id` null means "do not fetch". `model` null means the typed model name is invalid. */
export function useAssetSynthesis(id: string | null) {
  const provider: SynthesisProvider = useSynthesisSettingsStore((state) => state.provider);
  const model = validModel(useSynthesisSettingsStore((state) => state.models[state.provider]));
  const key = id === null || model === null ? null : synthesisPath(id, provider, model);
  const { remote, retry } = useRemoteData(
    key,
    (signal) => (key === null ? Promise.resolve(null) : fetchAssetSynthesis(key, signal).then(withRemoteSynthesisIcons)),
    synthesisCache,
  );
  return { remote, retry, provider, model };
}
