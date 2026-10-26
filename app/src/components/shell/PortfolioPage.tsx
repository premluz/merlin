import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { usePageStore } from '../../engine/stores/pageStore';
import { PageShell } from './PageShell';
import { HoldingsView } from './HoldingsView';
import { PortfolioDashboardView } from './PortfolioDashboardView';
import { RiskDashboardView } from './RiskDashboardView';

type PortfolioView = 'list' | 'dashboard' | 'risk';

// Order is the reading order (2026-10-26, direct order): the book's summary
// first, its limit posture next, the line-by-line list last.
const VIEWS: { value: PortfolioView; label: string }[] = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'risk', label: 'Risk' },
  { value: 'list', label: 'List' },
];

const PAGE_UI_KEY = 'portfolio';

function isView(value: unknown): value is PortfolioView {
  return VIEWS.some((view) => view.value === value);
}

// Portfolio (2026-10-25, nav consolidation order): Holdings and the
// Portfolio and Risk dashboards were three nav entries over one subject — the
// book. They are now views of one page. List = the wallet holdings table
// (was Holdings); Dashboard = aggregate derivatives exposure (was
// Portfolio); Risk = limit/breach/escalation posture (was Risk — the order
// named only List/Dashboard, so Risk joins as a third view rather than
// being dropped). Each view is the same component its own page used to be,
// minus the page shell, so nothing about their content changed. The chosen
// view lives in pageUiState (like Discover's grid/table), so it survives
// navigating away and back. Informational only — no trade/execute surface.
export function PortfolioPage() {
  const storedView = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.view);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const view: PortfolioView = isView(storedView) ? storedView : 'dashboard';

  return (
    <PageShell
      title="Portfolio"
      titleStartContent={
        <ToggleButtonGroup
          label="Portfolio view"
          type="single"
          value={view}
          onChange={(value) => value !== null && isView(value) && setPageUiState(PAGE_UI_KEY, { view: value })}
        >
          {VIEWS.map((option) => (
            <ToggleButton key={option.value} value={option.value} label={option.label}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
    >
      {view === 'list' && <HoldingsView />}
      {view === 'dashboard' && <PortfolioDashboardView />}
      {view === 'risk' && <RiskDashboardView />}
    </PageShell>
  );
}
