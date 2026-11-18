import type { Meta, StoryObj } from '@storybook/react-vite';
import { AssetCardGrid } from '../nodes/AssetCardGrid';
import { Happy } from '../nodes/AssetCardGrid.stories';
import { SkeletonMask } from './SkeletonMask';

const meta: Meta<typeof SkeletonMask> = {
  title: 'Shell/SkeletonMask',
  component: SkeletonMask,
};
export default meta;
type Story = StoryObj<typeof SkeletonMask>;

const sample = Happy.args?.data;
if (!sample) throw new Error('AssetCardGrid Happy story lost its data args; SkeletonMask story needs them');

export const Default: Story = {
  render: () => (
    <SkeletonMask>
      <AssetCardGrid data={sample} />
    </SkeletonMask>
  ),
};
