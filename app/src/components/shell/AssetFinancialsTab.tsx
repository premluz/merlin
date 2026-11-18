import { Panel } from '../nodes/Panel';
import { FinancialStatementChart } from '../nodes/FinancialStatementChart';
import { FinancialSummary } from '../nodes/FinancialSummary';
import { formatRevenue } from '../nodes/earningsMath';
import { AssetKeyStatsTable } from './AssetKeyStatsTable';
import { AssetSnippetCard } from './AssetSnippetCard';
import { AnimatedListItem } from './AnimatedListItem';
import { debtToAssetsPercent, debtToAssetsSeries, profitMarginPercent, summarizeFinancials } from '../../engine/financials';
import type { TradableAsset } from '../../contracts/tradableAsset';
import styles from './AssetFinancialsTab.module.css';

const signed = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

const debtHeadline = (change: number | undefined) =>
  change === undefined
    ? { value: 'Not reported', label: 'Debt to assets: not reported in standard filings' }
    : { value: signed(change), label: 'Debt to assets change Y/Y' };

// Financials tab (2026-11-06, direct order; reference: an income-statement and
// balance-sheet dashboard): each statement is a chart with its summary beside
// it. Equity-only — an asset without statements keeps the key statistics and
// snippet it always had, which stay below the statements.
export function AssetFinancialsTab({ asset }: { asset: TradableAsset }) {
  const financials = asset.financials;
  const summary = financials ? summarizeFinancials(financials) : undefined;
  const years = financials?.years ?? [];
  const latest = years[years.length - 1];
  const periods = years.map((year) => String(year.fiscalYear));
  const debtSeries = debtToAssetsSeries(years);
  const latestDebtRatio = latest ? debtToAssetsPercent(latest) : undefined;
  const subtitle = financials ? `Currency in ${financials.currency}` : undefined;
  let index = 0;

  return (
    <>
      {financials && summary && latest && (
        <div className={styles.container}>
          <div className={styles.grid}>
            <AnimatedListItem index={index++}>
              <Panel>
                <FinancialStatementChart
                  settleIn
                  title="Income statement"
                  {...(subtitle ? { subtitle } : {})}
                  periods={periods}
                  bars={[
                    { label: 'Revenue', values: years.map((year) => year.revenue) },
                    { label: 'Net income', values: years.map((year) => year.netIncome) },
                  ]}
                  line={{ label: 'Profit margin', values: years.map(profitMarginPercent) }}
                />
              </Panel>
            </AnimatedListItem>
            <AnimatedListItem index={index++}>
              <Panel>
                <FinancialSummary
                  headline={{ value: signed(summary.revenueGrowth), label: 'Revenue growth Y/Y' }}
                  rows={[
                    { label: 'Revenue', value: formatRevenue(latest.revenue), marker: 'barA' },
                    { label: 'Net income', value: formatRevenue(latest.netIncome), marker: 'barB' },
                    { label: 'Profit margin', value: `${profitMarginPercent(latest).toFixed(2)}%`, marker: 'line' },
                  ]}
                  footnote={`Latest fiscal year, ${summary.latestYear}`}
                />
              </Panel>
            </AnimatedListItem>
            <AnimatedListItem index={index++}>
              <Panel>
                <FinancialStatementChart
                  settleIn
                  title="Balance sheet"
                  {...(subtitle ? { subtitle } : {})}
                  periods={periods}
                  bars={[
                    { label: 'Total assets', values: years.map((year) => year.totalAssets) },
                    { label: 'Total liabilities', values: years.map((year) => year.totalLiabilities) },
                  ]}
                  {...(debtSeries ? { line: { label: 'Debt to assets', values: debtSeries } } : {})}
                />
              </Panel>
            </AnimatedListItem>
            <AnimatedListItem index={index++}>
              <Panel>
                <FinancialSummary
                  headline={debtHeadline(summary.debtToAssetsChange)}
                  rows={[
                    { label: 'Total assets', value: formatRevenue(latest.totalAssets), marker: 'barA' },
                    { label: 'Total liabilities', value: formatRevenue(latest.totalLiabilities), marker: 'barB' },
                    ...(latestDebtRatio === undefined
                      ? []
                      : [{ label: 'Debt to assets', value: `${latestDebtRatio.toFixed(2)}%`, marker: 'line' as const }]),
                  ]}
                  footnote={`Latest fiscal year, ${summary.latestYear}${debtSeries ? '' : '. Debt is not reported in standard filings.'}`}
                />
              </Panel>
            </AnimatedListItem>
          </div>
        </div>
      )}
      <AnimatedListItem index={index++}>
        <AssetKeyStatsTable title="Key statistics" stats={asset.keyStatsTable} />
      </AnimatedListItem>
      <AnimatedListItem index={index}>
        <AssetSnippetCard snippet={asset.snippet} />
      </AnimatedListItem>
    </>
  );
}
