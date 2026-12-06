import { useEffect, useState } from 'react';
import { TranscriptAndComposer } from './TranscriptAndComposer';
import './ArtifactStackMount.css';
import layout from './Frame.module.css';
import styles from './TranscriptPaneMount.module.css';

interface TranscriptPaneMountProps {
  show: boolean;
  // 'reflow' grows the pane's width in (the default, e.g. a chat toggle);
  // 'fade' appears at full width — the Home → page sequence, where the page
  // beside it is fading in at its final width at the same moment.
  entrance: 'reflow' | 'fade';
}

// Demo Flow #1 (Browse → Detail → Investigate, architect order) — the one
// genuinely new interaction: investigating from a place page (Entity
// Detail today, any place page for free) no longer requires navigating to
// Home to watch the trail play. Slides in using the same mount/unmount
// discipline as ArtifactStackMount (reused, not duplicated), from the
// trailing edge (2026-07-30: chat pane moved to rightmost, per the
// direct order in Frame.tsx's row, so it enters from the right like
// ArtifactStackMount does). Gated on sessionStore's activeThreadId alone,
// no new store: presentScene.ts already flips it the instant submitQuery
// is called, before the trail even plays — exactly the "chat slides in,
// then the trail plays" beat this order asks for.
export function TranscriptPaneMount({ show, entrance }: TranscriptPaneMountProps) {
  const [isMounted, setIsMounted] = useState(show);
  const [isExiting, setIsExiting] = useState(false);
  // Latched when the pane mounts: the sequence returns to 'idle' right after,
  // and switching animation-name mid-life would replay the width reflow.
  const [enteredBy, setEnteredBy] = useState(entrance);

  useEffect(() => {
    if (show) {
      if (!isMounted) setEnteredBy(entrance);
      setIsMounted(true);
      setIsExiting(false);
    } else if (isMounted) {
      setIsExiting(true);
    }
  }, [show, isMounted, entrance]);

  const handleExitEnd = () => {
    setIsMounted(false);
    setIsExiting(false);
  };

  if (!isMounted) return null;

  return (
    <div
      className={`${layout.transcriptPane} ${styles.pane}`}
      data-pane="transcript"
      style={{
        animationName: isExiting ? 'merlin-panel-reflow-out-basis' : enteredBy === 'fade' ? 'merlin-panel-fade-in' : 'merlin-panel-reflow-in-basis',
        animationDuration: isExiting ? 'var(--motion-exit-duration)' : 'var(--motion-enter-duration)',
        animationTimingFunction: isExiting ? 'var(--motion-exit-ease)' : 'var(--motion-enter-ease)',
      }}
      onAnimationEnd={isExiting ? handleExitEnd : undefined}
    >
      <TranscriptAndComposer />
    </div>
  );
}
