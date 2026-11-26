import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { FileInput } from '@astryxdesign/core/FileInput';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import type { HoldingsFileFormat, SkippedRow } from '../../engine/holdingsImport/types';
import styles from './ImportHoldingsDialog.module.css';

export const ACCEPTED_FILE_TYPES = '.csv,.xml,.pdf';
const DIALOG_WIDTH = 480;
const PDF_NOTE = 'PDF statements are read on a best-effort basis; a CSV or IBKR Flex export is more reliable.';
const PRIVACY_NOTE =
  'The file is read in this browser and is not uploaded. Imported holdings are kept for this session only and are gone after a reload.';

export type ImportStage =
  | { kind: 'idle' }
  | { kind: 'error'; reason: string }
  | { kind: 'preview'; format: HoldingsFileFormat; positionCount: number; skipped: SkippedRow[] };

export interface ImportHoldingsDialogViewProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  stage: ImportStage;
  file: File | null;
  label: string;
  onFileChange: (file: File | null) => void;
  onLabelChange: (label: string) => void;
  onConfirm: () => void;
}

function Preview({ stage, label, onLabelChange }: { stage: Extract<ImportStage, { kind: 'preview' }>; label: string; onLabelChange: (label: string) => void }) {
  const { positionCount, skipped } = stage;
  return (
    <>
      <Text type="body">
        {positionCount} position{positionCount === 1 ? '' : 's'} found
        {skipped.length > 0 ? `, ${skipped.length} row${skipped.length === 1 ? '' : 's'} skipped` : ''}.
      </Text>
      {skipped.length > 0 && (
        <List hasDividers density="compact">
          {skipped.map((row) => (
            <ListItem key={`${row.line}-${row.reason}`} label={`Row ${row.line}`} description={row.reason} />
          ))}
        </List>
      )}
      <TextInput label="Account label" value={label} onChange={onLabelChange} />
    </>
  );
}

export function ImportHoldingsDialogView({ isOpen, onOpenChange, stage, file, label, onFileChange, onLabelChange, onConfirm }: ImportHoldingsDialogViewProps) {
  const canConfirm = stage.kind === 'preview' && stage.positionCount > 0 && label.trim() !== '';
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader title="Import holdings" subtitle="Positions CSV, IBKR Flex XML or PDF statement" onOpenChange={onOpenChange} />
      <div className={styles.body}>
        <Text type="supporting" color="secondary">{PRIVACY_NOTE}</Text>
        <FileInput
          label="Holdings file"
          mode="dropzone"
          accept={ACCEPTED_FILE_TYPES}
          value={file}
          onChange={(files) => onFileChange(Array.isArray(files) ? (files[0] ?? null) : files)}
        />
        <Text type="supporting" color="secondary">{PDF_NOTE}</Text>
        {stage.kind === 'error' && <Banner status="error" title="Nothing was imported" description={stage.reason} />}
        {stage.kind === 'preview' && <Preview stage={stage} label={label} onLabelChange={onLabelChange} />}
        <div className={styles.footerRow}>
          <Button label="Cancel" variant="ghost" onClick={() => onOpenChange(false)} />
          <Button label="Import" variant="primary" isDisabled={!canConfirm} onClick={onConfirm} />
        </div>
      </div>
    </Dialog>
  );
}
