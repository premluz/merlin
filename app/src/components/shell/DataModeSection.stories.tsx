import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useDataModeStore, type DataMode } from '../../engine/stores/dataModeStore';
import { DataModeSection } from './DataModeSection';

// The section reads the persisted store directly, so each story pins the mode
// before the section mounts. Live also fires the gateway health check, which
// shows "not reachable" unless the local gateway happens to be running.
function withDataMode(mode: DataMode): Decorator {
  return (Story) => {
    useDataModeStore.setState({ dataMode: mode });
    return <Story />;
  };
}

const meta: Meta<typeof DataModeSection> = {
  title: 'Shell/DataModeSection',
  component: DataModeSection,
};
export default meta;
type Story = StoryObj<typeof DataModeSection>;

export const Demo: Story = { decorators: [withDataMode('demo')] };
export const Live: Story = { decorators: [withDataMode('live')] };
