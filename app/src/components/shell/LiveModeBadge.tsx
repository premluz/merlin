import { Badge } from '@astryxdesign/core/Badge';
import { useDataModeStore } from '../../engine/stores/dataModeStore';

// Demo mode renders nothing, so the demo chrome is unchanged.
export function LiveModeBadge() {
  const dataMode = useDataModeStore((state) => state.dataMode);
  return dataMode === 'live' ? <Badge variant="success" label="Live data" /> : null;
}
