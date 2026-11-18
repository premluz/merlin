import type { ReactNode, SVGProps } from 'react';
import {
  AdjustmentsHorizontalIcon,
  BookmarkIcon,
  BriefcaseIcon,
  Cog6ToothIcon,
  GlobeAltIcon,
  PresentationChartLineIcon,
  SignalIcon,
} from '@heroicons/react/24/outline';
import type { Page } from '../../engine/stores/pageStore';

// Sidebar navigation entries, shared with the command menu's "Go to" group —
// one list, two consumers. Reduced to the six working destinations
// (2026-10-25, nav consolidation order); Settings is pinned in the footer
// (SETTINGS_ITEM), so with it the nav is seven coherent items. Holdings,
// Portfolio and Risk are views of the one Portfolio page; Data Sources lives
// under Settings. Screener follows Discover as a regular top-level item.
// Discover uses the globe-grid glyph. Heroicons use the outline family;
// local glyphs follow the same 24px/currentColor/1.5-stroke convention.
//
// 'entities' is Discover: same page id as before, relabeled in Phase 14.
export type NavItem = { page: Page; label: string; icon: ReactNode };

export const SCREENER_ITEM: NavItem = {
  page: 'screener',
  label: 'Screener',
  icon: <AdjustmentsHorizontalIcon width={16} height={16} />,
};

export const NAV_ITEMS: NavItem[] = [
  { page: 'market-pulse', label: 'Market Pulse', icon: <SignalIcon width={16} height={16} /> },
  { page: 'entities', label: 'Discover', icon: <GlobeAltIcon width={16} height={16} /> },
  SCREENER_ITEM,
  { page: 'compare', label: 'Compare', icon: <PresentationChartLineIcon width={16} height={16} /> },
  { page: 'watchlist', label: 'Watchlist', icon: <BookmarkIcon width={16} height={16} /> },
  { page: 'portfolio', label: 'Portfolio', icon: <BriefcaseIcon width={16} height={16} /> },
  { page: 'alerts', label: 'Alerts', icon: <ThresholdAlertIcon width={16} height={16} /> },
];

export const SETTINGS_ITEM: { page: Page; label: string; icon: ReactNode } = {
  page: 'settings',
  label: 'Settings',
  icon: <Cog6ToothIcon width={16} height={16} />,
};

// No "add/new/plus" icon exists in Astryx's closed set (exhibit 11 —
// joins exhibit 8's missing bell, exhibit 9's missing diagonal-expand,
// exhibit 10's missing pulse/activity glyph). A collapsed "New
// investigation" is otherwise unreachable at all: SideNavItem hides
// itself in collapsed mode when given no icon (its own source, not
// guessed), which is why the control was invisible whenever the rail
// was collapsed. Built as a real IconType component (not a raw inline
// SVG) so it flows through Icon's own size/color plumbing exactly like
// every registered icon, matching Astryx's own default-icon convention
// (defaultIcons.tsx: 24x24 viewBox, currentColor, 1.5 stroke, round caps).
export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function ThresholdAlertIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      <path d="M5 4.5v15h15" />
      <path d="M6.5 10h12.5" strokeDasharray="1.5 2.5" />
      <path d="m7 16 3-3 2.5 1.5 3.5-4.5 2.5-1.5" />
      <circle cx="16" cy="10" r="1.8" fill="currentColor" stroke="none" />
    </svg>
  );
}
