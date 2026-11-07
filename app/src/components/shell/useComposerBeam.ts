import { useState, type AnimationEvent, type PointerEvent } from 'react';
import { useTrailStore } from '../../engine/stores/trailStore';
import styles from './ChatComposerBeam.module.css';

type BeamVariant = 'continuous' | 'interactive';
const HOVER_MOTION = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function isFlow(event: AnimationEvent<HTMLDivElement>): boolean {
  return event.nativeEvent.pseudoElement === '::after' && event.animationName === styles.composerBeamFlow;
}

export function useComposerBeam(isSubmitting: boolean, variant: BeamVariant = 'interactive') {
  const isTrailPlaying = useTrailStore((state) => state.skip !== null);
  const isThinking = isSubmitting || isTrailPlaying;
  const [isSliding, setIsSliding] = useState(false);

  return {
    className: styles.composerBeam,
    'data-beam-variant': variant,
    'data-beam-motion': variant === 'continuous' ? 'continuous' : isThinking ? 'thinking' : isSliding ? 'sliding' : 'rest',
    onPointerEnter(event: PointerEvent<HTMLDivElement>) {
      if (variant === 'interactive' && !isThinking && event.pointerType !== 'touch' && window.matchMedia(HOVER_MOTION).matches) {
        setIsSliding(true);
      }
    },
    onAnimationStart(event: AnimationEvent<HTMLDivElement>) {
      if (variant === 'interactive' && isFlow(event)) setIsSliding(true);
    },
    onAnimationIteration(event: AnimationEvent<HTMLDivElement>) {
      // Complete the lap after hover or thinking ends, without resetting its phase.
      if (variant === 'interactive' && !isThinking && isFlow(event)) setIsSliding(false);
    },
  };
}
