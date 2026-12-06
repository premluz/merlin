import { IconButton } from '@astryxdesign/core/IconButton';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import styles from './CollapsedPaneChip.module.css';

const PANE_LABELS: Record<string, string> = {
  transcript: 'Transcript',
  artifact: 'Artifacts',
};

// Phase 18's "labeled return point, one-click restore": what a pane
// becomes instead of vanishing outright when the collapse trigger picks
// it. Narrow on purpose — it should barely register against the row's
// own overflow math, unlike the pane it's standing in for.
export function CollapsedPaneChip({ pane }: { pane: string }) {
  const setCollapsedPane = useArtifactStore((state) => state.setCollapsedPane);
  const label = PANE_LABELS[pane] ?? pane;
  return (
    <div className={styles.root}>
      <IconButton
        label={`Restore ${label}`}
        tooltip={`Restore ${label}`}
        icon={<Icon icon="chevronLeft" size="sm" />}
        variant="ghost"
        size="sm"
        onClick={() => setCollapsedPane(pane, false)}
      />
      <Text type="label" color="secondary" className={styles.label}>
        {label}
      </Text>
    </div>
  );
}
