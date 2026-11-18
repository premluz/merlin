import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { PageShell } from './PageShell';

interface LiveModeUnavailableProps {
  title: string;
}

const SWITCH_LABEL = 'Switch to demo data';

export function LiveModeUnavailable({ title }: LiveModeUnavailableProps) {
  const setDataMode = useDataModeStore((state) => state.setDataMode);
  return (
    <PageShell title={title}>
      <EmptyState
        title="Not available in live mode"
        description={`${title} has no live data source yet. Switch to demo data to use it.`}
        actions={<Button label={SWITCH_LABEL} variant="secondary" onClick={() => setDataMode('demo')} />}
      />
    </PageShell>
  );
}
