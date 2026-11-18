import { PresentationChartLineIcon as ChartOutline } from '@heroicons/react/24/outline';
import { PresentationChartLineIcon as ChartSolid } from '@heroicons/react/24/solid';
import { IconButton } from '@astryxdesign/core/IconButton';
import {
  buildSeriesKey,
  useCompareStore,
  type CompareMetric,
} from '../../engine/stores/compareStore';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { usePageStore } from '../../engine/stores/pageStore';
import styles from './WatchToggleButton.module.css';

export interface CompareToggleButtonProps {
  entityId: string;
  name: string;
  metric?: CompareMetric;
  isAlwaysVisible?: boolean;
  navigateOnAdd?: boolean;
}

export function CompareToggleButton({
  entityId,
  name,
  metric = 'primary',
  isAlwaysVisible = false,
  navigateOnAdd = false,
}: CompareToggleButtonProps) {
  const dataMode = useDataModeStore((state) => state.dataMode);
  const seriesKey = buildSeriesKey(entityId, metric);
  const isCompared = useCompareStore((state) => {
    const items = dataMode === 'live' ? state.liveItems : state.demoItems;
    return items.some((item) => item.key === seriesKey);
  });
  const addSeries = useCompareStore((state) => state.addSeries);
  const toggleSeries = useCompareStore((state) => state.toggleSeries);
  const setPage = usePageStore((state) => state.setPage);

  function handleClick() {
    if (navigateOnAdd) {
      addSeries({ entityId, metric }, dataMode);
      setPage('compare');
      return;
    }
    toggleSeries({ entityId, metric }, dataMode);
  }

  const label = navigateOnAdd
    ? `Compare ${name}`
    : isCompared
      ? `Remove ${name} from compare`
      : `Add ${name} to compare`;

  const tooltip = navigateOnAdd
    ? 'Open in Compare'
    : isCompared
      ? 'Remove from compare'
      : 'Add to compare';

  return (
    <IconButton
      label={label}
      tooltip={tooltip}
      icon={isCompared ? <ChartSolid width={16} height={16} /> : <ChartOutline width={16} height={16} />}
      variant="ghost"
      size="sm"
      className={isCompared || isAlwaysVisible ? styles.watched : styles.trigger}
      data-watch-trigger={isCompared || isAlwaysVisible ? undefined : true}
      onClick={handleClick}
    />
  );
}
