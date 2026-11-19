import { useMemo } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { DEFAULT_MODEL_BY_PROVIDER, SynthesisProviderSchema, type SynthesisProvider } from '../../contracts/synthesis';
import { fetchGatewayHealth, type GatewayHealth } from '../../engine/liveData/liveDataClient';
import { createRemoteCache } from '../../engine/liveData/remoteCache';
import { useRemoteData } from '../../engine/liveData/useRemoteData';
import { useSynthesisSettingsStore, validModel } from '../../engine/stores/synthesisSettingsStore';
import { PageSection } from './PageSection';

const HEALTH_KEY = '/health';
const INVALID_MODEL = 'Use 1-100 letters, digits or . _ : / -';
const PROVIDER_HELP: Record<SynthesisProvider, string> = {
  openai: 'Calls the OpenAI API from the gateway. The key lives in mcp-server/.env and never reaches this page.',
  ollama: 'Runs on this machine through Ollama. Install a model with `ollama pull <name>`; nothing leaves your computer.',
  anthropic: 'Calls the Anthropic API from the local gateway. The key lives in mcp-server/.env and never reaches this page.',
};

type HostedProvider = Exclude<SynthesisProvider, 'ollama'>;
const KEY_VAR: Record<HostedProvider, string> = { openai: 'AI_KEY', anthropic: 'ANTHROPIC_API_KEY' };

// Key status comes from the gateway's own health report: the browser can only
// learn whether a key is set, never the key.
function KeyStatus({ provider }: { provider: HostedProvider }) {
  const cache = useMemo(() => createRemoteCache<GatewayHealth>(), []);
  const { remote } = useRemoteData(HEALTH_KEY, fetchGatewayHealth, cache);
  const keyVar = KEY_VAR[provider];
  if (remote.status === 'loading') return <Text type="supporting">Checking the gateway for {keyVar}…</Text>;
  if (remote.status !== 'ready') return <Text type="supporting">Gateway not reachable, so the key status is unknown.</Text>;
  const ready = remote.data.sources[provider] === 'ready';
  return <Text type="supporting">{ready ? `${keyVar} is set on the gateway.` : `No ${keyVar} in mcp-server/.env yet.`}</Text>;
}

export function SynthesisSection() {
  const provider = useSynthesisSettingsStore((state) => state.provider);
  const model = useSynthesisSettingsStore((state) => state.models[state.provider]);
  const setProvider = useSynthesisSettingsStore((state) => state.setProvider);
  const setModel = useSynthesisSettingsStore((state) => state.setModel);
  const description = `Default: ${DEFAULT_MODEL_BY_PROVIDER[provider]}`;
  const onModel = (value: string) => setModel(provider, value);

  return (
    <PageSection title="AI synthesis" source="Saved on this device">
      <SegmentedControl label="Model provider" value={provider} onChange={(value) => setProvider(SynthesisProviderSchema.parse(value))}>
        <SegmentedControlItem value="openai" label="OpenAI" />
        <SegmentedControlItem value="ollama" label="Local (Ollama)" />
        <SegmentedControlItem value="anthropic" label="Anthropic" />
      </SegmentedControl>
      {validModel(model) === null ? (
        <TextInput label="Model" description={description} value={model} onChange={onModel} status={{ type: 'error', message: INVALID_MODEL }} />
      ) : (
        <TextInput label="Model" description={description} value={model} onChange={onModel} />
      )}
      <Text type="supporting">{PROVIDER_HELP[provider]}</Text>
      {provider === 'ollama' ? null : <KeyStatus provider={provider} />}
      <Text type="supporting">
        Live mode only: writes "Why is this moving?" and Key issues on Entity Detail from the live price, key stats and recent
        headlines. Results are cached for 30 minutes per asset and model.
      </Text>
    </PageSection>
  );
}
