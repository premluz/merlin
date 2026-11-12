import { useEffect, useRef, useState, type AnimationEvent } from 'react';
import type { Page } from '../../engine/stores/pageStore';

export type PageSequencePhase = 'idle' | 'exiting' | 'receding' | 'entering' | 'arriving' | 'settling';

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
//
// Leaving Entity Detail (2026-10-25, motion-brief.md §5) uses the same hold:
// 'receding' shrinks and fades the whole page as one surface — it may be
// scrolled anywhere, so a header-led exit would play to nobody — and only
// then does the destination swap in and enter.
//
// Arriving at Entity Detail (2026-11-06, direct order: "should do the same on
// coming in") is the mirror of that exit: the whole page scales up from
// --motion-recede and fades in ('arriving'), from any page, so the push in
// and the pull back out read as one gesture. Every other destination keeps
// the plain fade-up ('entering').
//
// Every other swap — page to page, page to Home, Home to a page before any
// chat, and switching or clearing the thread on Home ("New investigation",
// reopening a past one) — used to cut in a single frame (2026-11-09, direct
// order: "no screen comes abruptly"). 'settling' is the floor under all of
// them: a short opacity-only fade, nothing travels, so it reads as the
// screen settling rather than as an animation.
interface SequenceOptions {
  // Desktop and not maximized — a display:none column never fires
  // animationend, and mobile has no shared row to choreograph.
  canAnimate: boolean;
  // The Home hand-off also needs an active chat to hand off.
  hasStartedChat: boolean;
  // The thread on screen. Changing it away from a live thread swaps Home's
  // content without a page change; null → thread is LandingState's own
  // collapse hand-off and is left to it.
  threadId: string | null;
}

function enterPhase(page: Page): PageSequencePhase {
  return page === 'entity-detail' ? 'arriving' : 'entering';
}

export function useHomeToPageSequence(page: Page, { canAnimate, hasStartedChat, threadId }: SequenceOptions): PageSequence {
  const [displayedPage, setDisplayedPage] = useState<Page>(page);
  const [phase, setPhase] = useState<PageSequencePhase>('idle');
  const latestPage = useRef(page);
  latestPage.current = page;
  const previousThreadId = useRef(threadId);

  useEffect(() => {
    if (page === displayedPage) return;
    if (displayedPage === 'home' && page !== 'home' && canAnimate && hasStartedChat) {
      setPhase('exiting');
      return;
    }
    if (displayedPage === 'entity-detail' && canAnimate) {
      setPhase('receding');
      return;
    }
    setDisplayedPage(page);
    setPhase(page === 'entity-detail' && canAnimate ? 'arriving' : 'settling');
  }, [page, displayedPage, canAnimate, hasStartedChat]);

  useEffect(() => {
    const previous = previousThreadId.current;
    previousThreadId.current = threadId;
    if (previous !== null && threadId !== previous && page === 'home' && displayedPage === 'home') setPhase('settling');
  }, [threadId, page, displayedPage]);

  // Only the column's own fade counts — page content (staggered list
  // items, chart reveals) fires animationend events that bubble up here.
  function onContentAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (phase === 'exiting' || phase === 'receding') {
      setDisplayedPage(latestPage.current);
      setPhase(latestPage.current === 'home' ? 'settling' : enterPhase(latestPage.current));
    } else if (phase === 'entering' || phase === 'arriving' || phase === 'settling') {
      setPhase('idle');
    }
  }

  return { displayedPage, phase, onContentAnimationEnd };
}
