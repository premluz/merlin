import type { Meta, StoryObj } from '@storybook/react-vite';
import { failed, loading, ready } from '../../contracts/remoteData';
import { synthesisSample } from '../../engine/liveData/useAssetSynthesis';
import { AiRationaleRail } from '../nodes/AiRationaleRail';
import { SynthesisView } from './SynthesisView';

const sample = synthesisSample();
const generated = { ...sample, provider: 'ollama' as const, model: 'qwen2.5:32b' };

const meta: Meta<typeof SynthesisView> = {
  title: 'Shell/SynthesisView',
  component: SynthesisView,
  args: {
    remote: ready(generated, '2026-11-18T09:30:00Z'),
    sample,
    provider: 'ollama',
    model: 'qwen2.5:32b',
    onRetry: () => undefined,
    children: ({ aiRationale }) => <AiRationaleRail summary={aiRationale.summary} sources={aiRationale.sources} asOf={aiRationale.asOf} />,
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const Writing: Story = { args: { remote: loading() } };
export const OllamaDown: Story = {
  args: { remote: failed('upstream-unavailable', 'ollama: not reachable at http://localhost:11434 — start it with `ollama serve`', true) },
};
export const InvalidModel: Story = { args: { model: null } };
