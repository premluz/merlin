import type { ReactNode } from 'react';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import type { Page } from '../../engine/stores/pageStore';
import { InvestigationsPage } from './InvestigationsPage';
import { EntitiesPage } from './EntitiesPage';
import { LiveDiscoverPage } from './LiveDiscoverPage';
import { LiveModeUnavailable } from './LiveModeUnavailable';
import { WatchlistPage } from './WatchlistPage';
import { MarketPulsePage } from './MarketPulsePage';
import { PortfolioPage } from './PortfolioPage';
import { AlertsPage } from './AlertsPage';
import { ScreenerPage } from './ScreenerPage';
import { SettingsPage } from './SettingsPage';
import { EntityDetailPage } from './EntityDetailPage';
import { NAV_ITEMS } from './sidebarNavItems';

// Pages with no live source yet (Phase 22); Market Pulse, Watchlist and
// Screener get one in Phase 23.
const LIVE_UNAVAILABLE: readonly Page[] = ['watchlist', 'portfolio', 'alerts', 'screener', 'market-pulse'];

function pageTitle(page: Page): string {
  const label = NAV_ITEMS.find((item) => item.page === page)?.label;
  if (label === undefined) throw new Error(`PageOutlet: no nav label for gated page "${page}"`);
  return label;
}

function demoPage(page: Page): ReactNode {
  switch (page) {
    case 'investigations':
      return <InvestigationsPage />;
    case 'entities':
      return <EntitiesPage />;
    case 'watchlist':
      return <WatchlistPage />;
    case 'portfolio':
      return <PortfolioPage />;
    case 'alerts':
      return <AlertsPage />;
    case 'screener':
      return <ScreenerPage />;
    case 'settings':
      return <SettingsPage />;
    case 'market-pulse':
      return <MarketPulsePage />;
    case 'entity-detail':
      return <EntityDetailPage />;
    case 'home':
      return null;
  }
}

function PageOutlet({ page }: { page: Page }) {
  const dataMode = useDataModeStore((state) => state.dataMode);
  if (dataMode === 'live') {
    if (LIVE_UNAVAILABLE.includes(page)) return <LiveModeUnavailable title={pageTitle(page)} />;
    if (page === 'entities') return <LiveDiscoverPage />;
  }
  return demoPage(page);
}

export function renderPage(page: Page): ReactNode {
  return page === 'home' ? null : <PageOutlet page={page} />;
}
