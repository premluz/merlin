import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { usePageStore } from '../../engine/stores/pageStore';

export type PortfolioView = 'overview' | 'risk' | 'list';

// Reading order (2026-10-26, direct order): the summary first, its limit
// posture next, the line-by-line list last.
const VIEWS: { value: PortfolioView; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'risk', label: 'Risk' },
  { value: 'list', label: 'List' },
];
const PAGE_UI_KEY = 'portfolio';

function isView(value: unknown): value is PortfolioView {
  return VIEWS.some((view) => view.value === value);
}

/** The chosen view lives in pageUiState, so it survives navigating away and back, in either data mode. */
export function usePortfolioView(): [PortfolioView, (view: PortfolioView) => void] {
  const storedView = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.view);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  return [isView(storedView) ? storedView : 'overview', (view) => setPageUiState(PAGE_UI_KEY, { view })];
}

export interface PortfolioViewSwitchProps {
  view: PortfolioView;
  onChange: (view: PortfolioView) => void;
}

export function PortfolioViewSwitch({ view, onChange }: PortfolioViewSwitchProps) {
  return (
    <ToggleButtonGroup label="Portfolio view" type="single" value={view} onChange={(value) => value !== null && isView(value) && onChange(value)}>
      {VIEWS.map((option) => (
        <ToggleButton key={option.value} value={option.value} label={option.label}>
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
