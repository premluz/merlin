import { useMemo } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Switch } from '@astryxdesign/core/Switch';
import hug from './SegmentedHug.module.css';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { DEFAULT_MODEL_BY_PROVIDER, SynthesisProviderSchema, type SynthesisProvider } from '../../contracts/synthesis';
import { fetchGatewayHealth, type GatewayHealth } from '../../engine/liveData/liveDataClient';
import type { RemoteData } from '../../contracts/remoteData';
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
const HOSTED_MODEL_LOCK = 'The hosted demo runs a fixed model to keep its daily cost capped.';
const PROVIDERS: { value: SynthesisProvider; label: string }[] = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'ollama', label: 'Local (Ollama)' },
  { value: 'anthropic', label: 'Anthropic' },
];

// Key status comes from the gateway's own health report: the browser can only
// learn whether a key is set, never the key.
function KeyStatus({ provider, health }: { provider: HostedProvider; health: RemoteData<GatewayHealth> }) {
  const keyVar = KEY_VAR[provider];
  if (health.status === 'loading') return <Text type="supporting">Checking the gateway for {keyVar}…</Text>;
  if (health.status !== 'ready') return <Text type="supporting">Gateway not reachable, so the key status is unknown.</Text>;
  if (health.data.sources[provider] === 'ready') return <Text type="supporting">{keyVar} is set on the gateway.</Text>;
  return <Text type="supporting">{health.data.hosted ? 'Not offered on this hosted demo.' : `No ${keyVar} in mcp-server/.env yet.`}</Text>;
}

export function SynthesisSection() {
  const provider = useSynthesisSettingsStore((state) => state.provider);
  const model = useSynthesisSettingsStore((state) => state.models[state.provider]);
  const setProvider = useSynthesisSettingsStore((state) => state.setProvider);
  const setModel = useSynthesisSettingsStore((state) => state.setModel);
  const sendOwnQuestions = useSynthesisSettingsStore((state) => state.sendOwnQuestions);
  const setSendOwnQuestions = useSynthesisSettingsStore((state) => state.setSendOwnQuestions);
  const description = `Default: ${DEFAULT_MODEL_BY_PROVIDER[provider]}`;
  const onModel = (value: string) => setModel(provider, value);
  const cache = useMemo(() => createRemoteCache<GatewayHealth>(), []);
  const { remote: health } = useRemoteData(HEALTH_KEY, fetchGatewayHealth, cache);
  // Hosted, the gateway serves only its priced models, so the rest are disabled rather than hidden.
  const hosted = health.status === 'ready' && health.data.hosted;
  const offered = (value: SynthesisProvider) => !hosted || (health.status === 'ready' && health.data.sources[value] === 'ready');

  return (
    <PageSection title="AI synthesis" source="Saved on this device">
      <SegmentedControl label="Model provider" className={hug.hug} value={provider} onChange={(value) => setProvider(SynthesisProviderSchema.parse(value))}>
        {PROVIDERS.map((item) => (
          <SegmentedControlItem key={item.value} value={item.value} label={item.label} isDisabled={!offered(item.value)} />
        ))}
      </SegmentedControl>
      {hosted ? (
        <TextInput label="Model" description={description} value={model} onChange={onModel} isDisabled disabledMessage={HOSTED_MODEL_LOCK} />
      ) : validModel(model) === null ? (
        <TextInput label="Model" description={description} value={model} onChange={onModel} status={{ type: 'error', message: INVALID_MODEL }} />
      ) : (
        <TextInput label="Model" description={description} value={model} onChange={onModel} />
      )}
      <Text type="supporting">{PROVIDER_HELP[provider]}</Text>
      {provider === 'ollama' ? null : <KeyStatus provider={provider} health={health} />}
      <Text type="supporting">
        Live mode only: writes "Why is this moving?" and Key issues on Entity Detail from the live price, key stats and recent
        headlines. Results are cached for 30 minutes per asset and model.
      </Text>
      <Switch
        label="Send questions about my holdings to the model"
        description="Off: a question about your portfolio, or about something you hold, is answered in this browser or not at all. On: the words of the question go to the gateway and the provider above. Your positions, quantities and costs are never sent either way, so the model answers without knowing them."
        value={sendOwnQuestions}
        onChange={setSendOwnQuestions}
      />
    </PageSection>
  );
}
