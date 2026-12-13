import { useCallback, useEffect, useRef } from 'react';
import styles from './commandMenuMorph.module.css';

// The top-bar field the menu grows out of and folds back into. Shell-level
// data attribute so TopBarSearch and CommandMenu never import each other.
export const MORPH_ORIGIN_ATTRIBUTE = 'data-command-menu-origin';

type Phase = 'measure' | 'in' | 'open' | 'out';

function dialogClass(): string {
  const name = styles.dialog;
  if (!name) throw new Error('commandMenuMorph.module.css lost its .dialog class');
  return name;
}

function setPhase(dialog: HTMLDialogElement, phase: Phase) {
  dialog.dataset.morph = phase;
}

function findOrigin(): DOMRect | null {
  const origin = document.querySelector(`[${MORPH_ORIGIN_ATTRIBUTE}]`);
  if (!origin) return null;
  const rect = origin.getBoundingClientRect();
  // A field hidden at this width has no shape to grow from: Astryx's own
  // entrance plays instead.
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

// Measured geometry, so it can only be set at runtime; the keyframes that
// read it live in commandMenuMorph.module.css with token timing. The menu
// rests centred under the field (kept inside the viewport), so it grows out
// of the field's own spot instead of flying to the middle of the screen.
function writeGeometry(dialog: HTMLDialogElement, origin: DOMRect) {
  const box = dialog.getBoundingClientRect();
  const centred = origin.left + origin.width / 2 - box.width / 2;
  const left = Math.min(Math.max(0, centred), window.innerWidth - box.width);
  dialog.style.setProperty('--morph-left-from', `${origin.left}px`);
  dialog.style.setProperty('--morph-top-from', `${origin.top}px`);
  dialog.style.setProperty('--morph-width-from', `${origin.width}px`);
  dialog.style.setProperty('--morph-height-from', `${origin.height}px`);
  dialog.style.setProperty('--morph-radius-from', `${origin.height / 2}px`);
  dialog.style.setProperty('--morph-left', `${left}px`);
  dialog.style.setProperty('--morph-width', `${box.width}px`);
  dialog.style.setProperty('--morph-height', `${box.height}px`);
}

// The results land after the dialog opens, so the box measured at open is
// shorter than the menu will be. The list is its own scroller, so its full
// content height is readable even while the box is still small: the growth
// target follows it live, capped at the dialog's max-height.
function trackSettledHeight(dialog: HTMLDialogElement): () => void {
  const list = dialog.querySelector<HTMLElement>('[role="listbox"]');
  if (!list) return () => undefined;
  const chrome = dialog.getBoundingClientRect().height - list.clientHeight;
  const cap = Number.parseFloat(getComputedStyle(dialog).maxHeight);
  const update = () => {
    const natural = chrome + list.scrollHeight;
    const target = Number.isFinite(cap) ? Math.min(cap, natural) : natural;
    dialog.style.setProperty('--morph-height', `${target}px`);
  };
  update();
  const observer = new MutationObserver(update);
  observer.observe(list, { childList: true, subtree: true });
  return () => observer.disconnect();
}

// The dialog's own fold only: Astryx empties the results as closing starts,
// which cancels the rows' animations long before the fold is done.
function whenFolded(dialog: HTMLDialogElement): Promise<void> {
  return Promise.all(dialog.getAnimations().map((animation) => animation.finished)).then(() => undefined);
}

function isSuperseded(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

// The ⌘K menu grows out of the top-bar search field, its content staggers
// in, and closing folds it back into the field (2026-12-11, direct order).
// Astryx's Dialog closes synchronously, so closing is requested here and the
// store only flips once the fold has finished.
export function useCommandMenuMorph(isOpen: boolean, setOpen: (isOpen: boolean) => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    closingRef.current = false;
    dialog.classList.add(dialogClass());
    const origin = findOrigin();
    if (!origin) {
      delete dialog.dataset.morph;
      return;
    }
    // Astryx's entrance transforms the box; measure it at rest.
    setPhase(dialog, 'measure');
    writeGeometry(dialog, origin);
    const stopTracking = trackSettledHeight(dialog);
    setPhase(dialog, 'in');
    // Rows re-mount on every keystroke; only the opening staggers them.
    const settle = () => {
      stopTracking();
      setPhase(dialog, 'open');
    };
    dialog.addEventListener('input', settle, { once: true });
    whenFolded(dialog).then(stopTracking, (error: unknown) => {
      stopTracking();
      if (!isSuperseded(error)) throw new Error('Command menu opening failed', { cause: error });
    });
    return () => {
      stopTracking();
      dialog.removeEventListener('input', settle);
    };
  }, [isOpen]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    const dialog = dialogRef.current;
    const origin = findOrigin();
    if (!dialog || !origin) {
      setOpen(false);
      return;
    }
    closingRef.current = true;
    writeGeometry(dialog, origin);
    setPhase(dialog, 'out');
    whenFolded(dialog)
      .catch((error: unknown) => {
        // A cancelled fold (dialog torn down mid-way) still means closed.
        if (!isSuperseded(error)) throw new Error('Command menu fold failed', { cause: error });
      })
      .then(() => setOpen(false));
  }, [setOpen]);

  return { dialogRef, requestClose };
}
