import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { RemoteData } from '../../contracts/remoteData';
import { summarizeHoldings, valueHoldings, type ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { Metric } from '../nodes/Metric';
import { MetricGrid } from '../nodes/MetricGrid';
import { AsyncState } from './AsyncState';
import { formatAssetPrice } from './formatAssetPrice';
import { LiveHoldingsAccountSection } from './LiveHoldingsAccountSection';
import { formatSignedMoney } from './liveHoldingsTable';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';

const IMPORT_LABEL = 'Import holdings';
const IMPORT_ANOTHER_LABEL = 'Import another file';
const NOT_AVAILABLE = '—';

export interface LivePortfolioViewProps {
  accounts: ImportedAccount[];
  /** Valued positions of every account, concatenated in account order. */
  remote: RemoteData<ValuedHolding[]>;
  onImport: () => void;
  onRemove: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onRetry: () => void;
}

function splitByAccount(accounts: ImportedAccount[], holdings: ValuedHolding[]): ValuedHolding[][] {
  let offset = 0;
  return accounts.map((account) => {
    const slice = holdings.slice(offset, offset + account.positions.length);
    offset += account.positions.length;
    return slice;
  });
}

function Summary({ holdings }: { holdings: ValuedHolding[] }) {
  const summary = summarizeHoldings(holdings);
  return (
    <PageSection title="Overview">
      <MetricGrid>
        <Metric label="Market value" value={formatAssetPrice(summary.marketValue)} />
        <Metric label="Total gain" value={summary.gain === null ? NOT_AVAILABLE : formatSignedMoney(summary.gain)} />
        <Metric label="Positions priced" value={summary.pricedCount} />
        <Metric label="Positions not priced" value={summary.unpricedCount} />
      </MetricGrid>
    </PageSection>
  );
}

// Presentational half of the live Portfolio: stories drive it without a gateway.
export function LivePortfolioView({ accounts, remote, onImport, onRemove, onOpenDetail, onRetry }: LivePortfolioViewProps) {
  if (accounts.length === 0) {
    return (
      <PageShell title="Portfolio">
        <EmptyState
          title="No holdings imported yet"
          description="Import a positions CSV or an IBKR Flex XML export to value it at live prices. The file is read in this browser and never uploaded; holdings last for this session only."
          actions={<Button label={IMPORT_LABEL} variant="primary" onClick={onImport} />}
        />
      </PageShell>
    );
  }
  const sample = valueHoldings(accounts.flatMap((account) => account.positions), []);
  return (
    <PageShell title="Portfolio" titleEndContent={<Button label={IMPORT_ANOTHER_LABEL} variant="secondary" onClick={onImport} />}>
      <AsyncState remote={remote} sample={sample} onRetry={onRetry} emptyTitle="No holdings to value">
        {(holdings) => (
          <>
            <Summary holdings={holdings} />
            {splitByAccount(accounts, holdings).map((slice, index) => {
              const account = accounts[index];
              if (account === undefined) throw new Error(`LivePortfolioView: no account at index ${index}`);
              return (
                <LiveHoldingsAccountSection key={account.id} account={account} holdings={slice} onRemove={onRemove} onOpenDetail={onOpenDetail} />
              );
            })}
          </>
        )}
      </AsyncState>
    </PageShell>
  );
}
