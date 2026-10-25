import { useEffect, useRef, useState, type AnimationEvent } from 'react';
import type { Page } from '../../engine/stores/pageStore';

export type PageSequencePhase = 'idle' | 'exiting' | 'entering';

interface PageSequence {
  displayedPage: Page;
  phase: PageSequencePhase;
  onContentAnimationEnd: (event: AnimationEvent<HTMLDivElement>) => void;
}

// Home (transcript + composer centred) → a page (page pane + chat docked
// right) used to swap in one frame: the page mounted full-width while the
// chat pane grew its width beside it, so the two fought for the row
// (2026-10-14, direct feedback: "abrupt... fighting for the space, we need a
// sequence"). This holds the page change back until Home's own content has
// faded out, then lets the page and the docked chat appear together at
// their final widths. Phases advance on the content column's own
// animationend, so timing comes from the motion tokens, not a JS clock.
export function useHomeToPageSequence(page: Page, isSequenced: boolean): PageSequence {
  const [displayedPage, setDisplayedPage] = useState<Page>(page);
  const [phase, setPhase] = useState<PageSequencePhase>('idle');
  const latestPage = useRef(page);
  latestPage.current = page;

  useEffect(() => {
    if (page === displayedPage) return;
    if (displayedPage === 'home' && page !== 'home' && isSequenced) {
      setPhase('exiting');
      return;
    }
    setDisplayedPage(page);
    setPhase('idle');
  }, [page, displayedPage, isSequenced]);

  // Only the column's own fade counts — page content (staggered list
  // items, chart reveals) fires animationend events that bubble up here.
  function onContentAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (phase === 'exiting') {
      setDisplayedPage(latestPage.current);
      setPhase(latestPage.current === 'home' ? 'idle' : 'entering');
    } else if (phase === 'entering') {
      setPhase('idle');
    }
  }

  return { displayedPage, phase, onContentAnimationEnd };
}
