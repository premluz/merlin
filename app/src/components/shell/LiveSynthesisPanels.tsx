import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useAssetSynthesis, synthesisSample } from '../../engine/liveData/useAssetSynthesis';
import { AiRationaleRail } from '../nodes/AiRationaleRail';
import { KeyIssuesCard } from '../nodes/KeyIssuesCard';
import { SynthesisView } from './SynthesisView';

// Live-mode bodies for "Why is this moving?" and "Key issues". Both read the
// same cached synthesis, so the panels never trigger two model runs.

export function LiveWhyMoving({ assetId }: { assetId: string }) {
  const { remote, retry, provider, model } = useAssetSynthesis(assetId);
  return (
    <SynthesisView remote={remote} sample={synthesisSample()} provider={provider} model={model} onRetry={retry}>
      {({ aiRationale }) => <AiRationaleRail summary={aiRationale.summary} sources={aiRationale.sources} asOf={aiRationale.asOf} />}
    </SynthesisView>
  );
}

export function LiveKeyIssues({ assetId }: { assetId: string }) {
  const { remote, retry, provider, model } = useAssetSynthesis(assetId);
  return (
    <SynthesisView remote={remote} sample={synthesisSample()} provider={provider} model={model} onRetry={retry}>
      {({ keyIssues }) =>
        keyIssues.length === 0 ? (
          <EmptyState title="No contested topics" description="The model found no well-sourced bull/bear split for this asset." />
        ) : (
          <KeyIssuesCard issues={keyIssues} />
        )
      }
    </SynthesisView>
  );
}
