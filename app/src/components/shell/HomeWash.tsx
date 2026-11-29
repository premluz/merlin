import type { ReactNode } from 'react';
import styles from './HomeWash.module.css';

interface HomeWashProps {
  isFaded: boolean;
  children: ReactNode;
}

// The Home page's accent wash, wrapped around whichever Home content is
// showing (landing or transcript) rather than drawn inside LandingState
// (2026-11-29, direct order: fade "very calmly" as text is entered and the
// composer moves down). Inside LandingState it unmounted the moment the query
// committed, cutting the fade off mid-way; out here it outlives that swap, so
// the fade always runs its full length.
export function HomeWash({ isFaded, children }: HomeWashProps) {
  return <div className={isFaded ? `${styles.root} ${styles.faded}` : styles.root}>{children}</div>;
}
