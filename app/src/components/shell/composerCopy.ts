import type { DataMode } from '../../engine/stores/dataModeStore';

// "The venue" is the demo universe's own fictional trading venue; live mode
// has no venue, only the companies, coins and market the gateway covers.
export const COMPOSER_PLACEHOLDER: Record<DataMode, string> = {
  demo: 'Ask a question about the venue…',
  live: 'Ask about a company, a coin or the market…',
};
