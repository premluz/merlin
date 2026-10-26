import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Button } from '@astryxdesign/core/Button';
import { ThemeControls } from './ThemeControls';
import styles from './UserThemeDialog.module.css';

interface UserThemeDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

// Analyst menu → Theme (2026-10-20). Pick a preset or drag the hue; every
// token in the app is re-derived from that one hue by theme.user.css — the
// controls (ThemeControls, shared with Settings) only write the choice into
// userThemeStore. Session-scoped.
export function UserThemeDialog({ isOpen, onOpenChange }: UserThemeDialogProps) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} purpose="form" width={460}>
      <DialogHeader title="Theme" subtitle="Pick a colour — every token is derived from it live" onOpenChange={onOpenChange} />
      <div className={styles.body}>
        <ThemeControls />
        <div className={styles.footer}>
          <Button label="Done" variant="primary" onClick={() => onOpenChange(false)} />
        </div>
      </div>
    </Dialog>
  );
}
