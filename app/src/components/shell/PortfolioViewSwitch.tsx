import type { ReactNode } from 'react';
import { Selector } from '@astryxdesign/core/Selector';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { usePageStore } from '../../engine/stores/pageStore';
import styles from './PortfolioViewSwitch.module.css';

export type PortfolioView = 'overview' | 'risk' | 'list';

// Reading order (2026-10-26, direct order): the summary first, its limit
// posture next, the line-by-line list last.
const VIEWS: { value: PortfolioView; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'risk', label: 'Risk' },
  { value: 'list', label: 'Holdings' },
];
const PAGE_UI_KEY = 'portfolio';
/** The account filter's "no filter" value. */
export const ALL_ACCOUNTS = 'all';
const ALL_ACCOUNTS_LABEL = 'All accounts';
const ACCOUNT_LABEL = 'Account';
const ONE_ACCOUNT_MESSAGE = 'Import a second account to look at one on its own';

function isView(value: unknown): value is PortfolioView {
  return VIEWS.some((view) => view.value === value);
}

/** The chosen view lives in pageUiState, so it survives navigating away and back, in either data mode. */
export function usePortfolioView(): [PortfolioView, (view: PortfolioView) => void] {
  const storedView = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.view);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  return [isView(storedView) ? storedView : 'overview', (view) => setPageUiState(PAGE_UI_KEY, { view })];
}

/** Which account the three views cover; kept beside the view, and reset to all when the stored account is gone. */
export function usePortfolioAccount(): [string, (account: string) => void] {
  const stored = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.account);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  return [typeof stored === 'string' ? stored : ALL_ACCOUNTS, (account) => setPageUiState(PAGE_UI_KEY, { account })];
}

export interface PortfolioAccountOption {
  id: string;
  label: string;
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

export interface PortfolioToolbarProps extends PortfolioViewSwitchProps {
  accounts: readonly PortfolioAccountOption[];
  /** An account id, or ALL_ACCOUNTS. */
  account: string;
  onAccountChange: (account: string) => void;
  endContent?: ReactNode;
}

/** The view switch and the account filter as the page's first row, where Market Pulse and Screener keep their tabs, with an optional action at the far end. */
export function PortfolioToolbar({ view, onChange, accounts, account, onAccountChange, endContent }: PortfolioToolbarProps) {
  const options = [{ value: ALL_ACCOUNTS, label: ALL_ACCOUNTS_LABEL }, ...accounts.map(({ id, label }) => ({ value: id, label }))];
  const hasChoice = accounts.length > 1;
  return (
    <div className={styles.toolbar}>
      <div className={styles.filters}>
        <PortfolioViewSwitch view={view} onChange={onChange} />
        {/* One account leaves nothing to choose: disabled with its reason, not hidden (honest controls). */}
        <Selector
          label={ACCOUNT_LABEL}
          isLabelHidden
          options={options}
          value={accounts.some(({ id }) => id === account) ? account : ALL_ACCOUNTS}
          onChange={onAccountChange}
          isDisabled={!hasChoice}
          {...(hasChoice ? {} : { disabledMessage: ONE_ACCOUNT_MESSAGE })}
        />
      </div>
      {endContent}
    </div>
  );
}
