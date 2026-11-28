import { useState } from 'react';
import { parseHoldingsBytes } from '../../engine/holdingsImport/parseHoldingsBytes';
import type { HoldingsFileFormat, ImportedPosition, ImportedTransaction } from '../../engine/holdingsImport/types';
import { ImportHoldingsDialogView, type ImportStage } from './ImportHoldingsDialogView';

export interface ImportedFile {
  label: string;
  format: HoldingsFileFormat;
  positions: ImportedPosition[];
  transactions?: ImportedTransaction[];
}

interface ImportHoldingsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: (input: ImportedFile) => void;
}

interface Loaded {
  file: File | null;
  stage: ImportStage;
  positions: ImportedPosition[];
  transactions?: ImportedTransaction[];
}

const EMPTY: Loaded = { file: null, stage: { kind: 'idle' }, positions: [] };
const FILE_EXTENSION = /\.[^.]+$/;

// "schwab-positions.csv" → "schwab-positions": the label names an account, not a file.
const defaultLabel = (fileName: string): string => fileName.replace(FILE_EXTENSION, '') || fileName;

async function load(file: File): Promise<Loaded> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    return { file, stage: { kind: 'error', reason: `Could not read "${file.name}": ${cause}` }, positions: [] };
  }
  const result = await parseHoldingsBytes(file.name, bytes);
  if (!result.ok) return { file, stage: { kind: 'error', reason: result.reason }, positions: [] };
  const stage: ImportStage = { kind: 'preview', format: result.format, positionCount: result.positions.length, skipped: result.skipped };
  return { file, stage, positions: result.positions, ...(result.transactions === undefined ? {} : { transactions: result.transactions }) };
}

// Stateful half: reads and parses the picked file in the browser. State is
// reset on close so a reopened dialog never shows the previous file.
export function ImportHoldingsDialog({ isOpen, onOpenChange, onConfirm }: ImportHoldingsDialogProps) {
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);
  const [label, setLabel] = useState('');

  const close = (nextOpen: boolean) => {
    if (!nextOpen) {
      setLoaded(EMPTY);
      setLabel('');
    }
    onOpenChange(nextOpen);
  };

  const pick = (file: File | null) => {
    if (file === null) {
      setLoaded(EMPTY);
      setLabel('');
      return;
    }
    setLabel(defaultLabel(file.name));
    setLoaded({ file, stage: { kind: 'reading' }, positions: [] });
    // A slower earlier read must not overwrite the newer pick.
    void load(file).then((next) => setLoaded((current) => (current.file === file ? next : current)));
  };

  const confirm = () => {
    if (loaded.stage.kind !== 'preview') return;
    const transactions = loaded.transactions === undefined ? {} : { transactions: loaded.transactions };
    onConfirm({ label: label.trim(), format: loaded.stage.format, positions: loaded.positions, ...transactions });
    close(false);
  };

  return (
    <ImportHoldingsDialogView
      isOpen={isOpen}
      onOpenChange={close}
      stage={loaded.stage}
      file={loaded.file}
      label={label}
      onFileChange={pick}
      onLabelChange={setLabel}
      onConfirm={confirm}
    />
  );
}
