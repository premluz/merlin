import type { Meta, StoryObj } from '@storybook/react-vite';
import { ImportHoldingsDialogView } from './ImportHoldingsDialogView';

const SAMPLE_FILE = new File([''], 'positions.csv', { type: 'text/csv' });

const meta: Meta<typeof ImportHoldingsDialogView> = {
  title: 'Shell/ImportHoldingsDialog',
  component: ImportHoldingsDialogView,
  args: {
    isOpen: true,
    onOpenChange: () => undefined,
    stage: { kind: 'idle' },
    file: null,
    label: '',
    onFileChange: () => undefined,
    onLabelChange: () => undefined,
    onConfirm: () => undefined,
  },
};
export default meta;
type Story = StoryObj<typeof ImportHoldingsDialogView>;

export const Idle: Story = {};
export const ParseError: Story = {
  args: { file: SAMPLE_FILE, stage: { kind: 'error', reason: 'This looks like a transaction ledger, not a positions export.' } },
};
export const PreviewWithSkippedRows: Story = {
  args: {
    file: SAMPLE_FILE,
    label: 'positions.csv',
    stage: {
      kind: 'preview',
      format: 'csv',
      positionCount: 5,
      skipped: [
        { line: 4, reason: 'Quantity is not a number' },
        { line: 9, reason: 'Missing symbol' },
      ],
    },
  },
};
