import { valueHoldings, type ValuedHolding } from '../liveData/liveHoldings';
import { buildSampleAccounts, readSamplePrices } from '../portfolio/samplePortfolio';

export interface DemoPortfolio {
  holdings: ValuedHolding[];
  sectors: ReadonlyMap<string, string>;
}

/** Demo mode's portfolio, as its Portfolio page builds it: the bundled sample files valued at the bundled illustrative prices. */
export function demoPortfolio(): DemoPortfolio {
  const prices = readSamplePrices();
  const positions = buildSampleAccounts().flatMap((account) => account.positions);
  return { holdings: valueHoldings(positions, prices.assets), sectors: prices.market.sectors };
}
