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
export const Reading: Story = { args: { file: SAMPLE_FILE, stage: { kind: 'reading' } } };
export const ParseError: Story = {
  args: { file: SAMPLE_FILE, stage: { kind: 'error', reason: 'This looks like a transaction ledger, not a positions export.' } },
};
export const PreviewWithSkippedRows: Story = {
  args: {
    file: SAMPLE_FILE,
    label: 'positions',
    stage: {
      kind: 'preview',
      format: 'csv',
      positionCount: 5,
      skipped: [
        { line: 4, reason: 'Quantity is not a number' },
        { line: 9, reason: 'Missing symbol' },
        { line: 12, reason: 'row has 3 columns, the header has 7; not guessed' },
        { line: 13, reason: 'row has 2 columns, the header has 7; not guessed' },
        { line: 14, reason: 'summary row "Total", not a position' },
        { line: 15, reason: 'row has 4 columns, the header has 7; not guessed' },
        { line: 16, reason: 'row has 2 columns, the header has 7; not guessed' },
      ],
    },
  },
};
