import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { startNewInvestigation } from '../../engine/newInvestigation';

// The sidebar's Merlin heading links home (2026-12-08, direct order). Pages
// are a store, not a router, so the heading's href only marks it as a link;
// the click does the same as the Home item. Astryx's SideNavHeading renders
// it through its `as` slot, passing its own props on.
export function BrandHomeLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const goHome = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    startNewInvestigation();
  };
  return <a {...props} onClick={goHome} />;
}
