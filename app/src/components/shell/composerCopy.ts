import type { DataMode } from '../../engine/stores/dataModeStore';

// "The venue" is the demo universe's own fictional trading venue; live mode
// has no venue, only the companies, coins and market the gateway covers.
export const COMPOSER_PLACEHOLDER: Record<DataMode, string> = {
  demo: 'Ask about your portfolio, markets, or any asset…',
  live: 'Ask about your portfolio, markets, or any asset…',
};
