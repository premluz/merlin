import { DemoPortfolioView } from './DemoPortfolioView';

// Demo-mode Portfolio. DemoPortfolioView owns its PageShell so the view/account
// toolbar sits in the sticky PaneTitleBar, matching LivePortfolioView.
export function PortfolioPage() {
  return <DemoPortfolioView />;
}
