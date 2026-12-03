import { useMemo } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import hug from './SegmentedHug.module.css';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { DataModeSchema, useDataModeStore } from '../../engine/stores/dataModeStore';
import { fetchGatewayHealth, type GatewayHealth } from '../../engine/liveData/liveDataClient';
import { createRemoteCache } from '../../engine/liveData/remoteCache';
import { loadSamplePortfolio, removeSamplePortfolio } from '../../engine/portfolio/samplePortfolio';
import { useImportedHoldingsStore } from '../../engine/stores/importedHoldingsStore';
import { useRemoteData } from '../../engine/liveData/useRemoteData';
import { DataErrorState } from './DataErrorState';
import { PageSection } from './PageSection';

const MODE_LABEL = 'Data mode';
const HEALTH_KEY = '/health';
const GATEWAY_START_HINT = 'Start it with `pnpm --filter mcp-server dev`, then retry.';

function GatewayStatus() {
  // Fresh cache per mount: a remembered "reachable" would be misleading here.
  const cache = useMemo(() => createRemoteCache<GatewayHealth>(), []);
  const { remote, retry } = useRemoteData(HEALTH_KEY, fetchGatewayHealth, cache);
  switch (remote.status) {
    case 'loading':
      return <Text type="supporting">Checking gateway…</Text>;
    case 'error':
      return <DataErrorState title="Gateway not reachable" message={remote.code === 'upstream-unavailable' ? GATEWAY_START_HINT : remote.message} retryable={remote.retryable} onRetry={retry} />;
    case 'empty':
      return <Text type="supporting">{remote.reason}</Text>;
    case 'ready':
      return <Text type="supporting">{remote.data.ok ? 'Gateway reachable.' : 'Gateway responded but reports a problem.'}</Text>;
  }
}

// Live mode only: demo mode's Portfolio always shows the sample. The switch
// reads the stored holdings, so removing the sample accounts on the
// Portfolio page turns it off here too.
function SamplePortfolioSwitch() {
  const hasSample = useImportedHoldingsStore((state) => state.accounts.some((account) => account.isSample === true));
  return (
    <Switch
      label="Sample portfolio"
      description="Adds the built-in sample accounts to Portfolio, valued at live prices, alongside anything you import. Saved on this device."
      value={hasSample}
      onChange={(next) => (next ? loadSamplePortfolio() : removeSamplePortfolio())}
    />
  );
}

export function DataModeSection() {
  const dataMode = useDataModeStore((state) => state.dataMode);
  const setDataMode = useDataModeStore((state) => state.setDataMode);
  return (
    <PageSection title="Data" source="Saved on this device">
      <SegmentedControl
        label={MODE_LABEL}
        className={hug.hug}
        value={dataMode}
        onChange={(value) => setDataMode(DataModeSchema.parse(value))}
      >
        <SegmentedControlItem value="demo" label="Demo" />
        <SegmentedControlItem value="live" label="Live" />
      </SegmentedControl>
      <Text type="supporting">
        Demo uses the built-in fictional universe, and a sample portfolio at illustrative prices. Live uses real market
        data, served by the gateway, and values your imported holdings at live prices. Pages with no live source say so.
      </Text>
      {dataMode === 'live' ? <GatewayStatus /> : null}
      {dataMode === 'live' ? <SamplePortfolioSwitch /> : null}
    </PageSection>
  );
}
