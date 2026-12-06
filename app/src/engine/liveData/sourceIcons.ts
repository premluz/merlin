import type { ThinkingStepSource } from "../../contracts/thinking";
import type { AssetSynthesis } from "../../contracts/synthesis";
import type { MarketSummary } from "../../contracts/marketSummary";
import type { RemoteData } from "../../contracts/remoteData";
import { sourceIconUrl } from "./newsEnrichment";

// Icons are derived here from each source's link and replace whatever the
// wire carried, so a model can never choose an image URL for the page.
function withIcon({ name, ref, title }: ThinkingStepSource): ThinkingStepSource {
  const iconUrl = sourceIconUrl(ref, name);
  return {
    name,
    ref,
    ...(title === undefined ? {} : { title }),
    ...(iconUrl === undefined ? {} : { iconUrl }),
  };
}

function withSynthesisIcons(synthesis: AssetSynthesis): AssetSynthesis {
  return {
    ...synthesis,
    aiRationale: { ...synthesis.aiRationale, sources: synthesis.aiRationale.sources.map(withIcon) },
    keyIssues: synthesis.keyIssues.map((issue) => ({
      ...issue,
      bullishView: { ...issue.bullishView, sources: issue.bullishView.sources.map(withIcon) },
      bearishView: { ...issue.bearishView, sources: issue.bearishView.sources.map(withIcon) },
    })),
  };
}

export function withRemoteSynthesisIcons(remote: RemoteData<AssetSynthesis> | null): RemoteData<AssetSynthesis> | null {
  if (remote === null || remote.status !== "ready") return remote;
  return { ...remote, data: withSynthesisIcons(remote.data) };
}

export function withRemoteSummaryIcons(remote: RemoteData<MarketSummary> | null): RemoteData<MarketSummary> | null {
  if (remote === null || remote.status !== "ready") return remote;
  const topics = remote.data.topics.map((topic) => ({ ...topic, sources: topic.sources.map(withIcon) }));
  return { ...remote, data: { ...remote.data, topics } };
}
