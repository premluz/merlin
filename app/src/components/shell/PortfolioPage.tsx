import { PageShell } from './PageShell';
import { DemoPortfolioView } from './DemoPortfolioView';
import { PortfolioViewSwitch, usePortfolioView } from './PortfolioViewSwitch';

// Demo-mode Portfolio. Holdings and the Portfolio and Risk dashboards were
// consolidated into views of one page (2026-10-25). Phase 34: all three views
// now read the one sample portfolio (broker files through the real import
// path), the same views live mode shows over imported accounts. The old
// derivatives desk (Risk) and wallet table (List) were retired with Prem's
// approval. Informational only — no trade/execute surface.
export function PortfolioPage() {
  const [view, setView] = usePortfolioView();
  return (
    <PageShell title="Portfolio" titleStartContent={<PortfolioViewSwitch view={view} onChange={setView} />}>
      <DemoPortfolioView view={view} />
    </PageShell>
  );
}
