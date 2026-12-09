import type { ReactNode } from 'react';
import styles from './HomeWash.module.css';

interface HomeWashProps {
  isFaded: boolean;
  children: ReactNode;
}

// The Home page's accent wash, wrapped around whichever Home content is
// showing (landing or transcript) rather than drawn inside LandingState
// (2026-11-29, direct order: fade "very calmly" as the composer moves down;
// since 2026-12-02 on submit, not on typing). Inside LandingState it unmounted the moment the query
// committed, cutting the fade off mid-way; out here it outlives that swap, so
// the fade always runs its full length.
// Class for the element that draws the wash (Frame.tsx's pane column), so
// it reaches up behind the top bar.
export const homeWashHostClass = styles.host ?? '';

export function HomeWash({ isFaded, children }: HomeWashProps) {
  return <div className={isFaded ? `${styles.root} ${styles.faded}` : styles.root}>{children}</div>;
}
