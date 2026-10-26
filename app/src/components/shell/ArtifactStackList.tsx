import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { Icon } from '@astryxdesign/core/Icon';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import type { Artifact } from '../../engine/stores/artifactStore';
import type { Turn } from '../../engine/stores/sessionStore';
import { DocumentIcon } from './DocumentIcon';
import styles from './ArtifactStackList.module.css';

export interface StackRow {
  artifactId: string;
  artifact: Artifact;
  turn: Turn;
  version: number;
}

const MODULE_LABEL: Record<string, string> = {
  discover: 'Discover',
  research: 'Research',
  investigate: 'Investigate',
  monitor: 'Monitor',
  portfolio: 'Portfolio',
};

// Artifact list rows (2026-10-25, direct order: "formatting of artifact
// list is off style", reference: ElevenLabs' trending-voices rows): icon
// tile, title, the question that produced it, then a quiet meta line
// (module · version · status dot). No dividers; the row itself carries the
// hover/selected fill. Status keeps ArtifactCard's tone vocabulary (Alert
// for Monitor, else Ready) as a dot rather than a filled pill, so it stops
// out-shouting the title.
export function ArtifactStackList({
  rows,
  openArtifactId,
  onOpen,
}: {
  rows: StackRow[];
  openArtifactId: string | null;
  onOpen: (artifactId: string) => void;
}) {
  return (
    <List density="compact" className={styles.list}>
      {rows.map(({ artifactId, artifact, turn, version }) => {
        const isMonitor = artifact.module === 'monitor';
        return (
          <ListItem
            key={artifactId}
            className={styles.row}
            isSelected={artifactId === openArtifactId}
            onClick={() => onOpen(artifactId)}
            startContent={
              <span className={styles.tile}>
                <Icon icon={DocumentIcon} size="sm" color="secondary" />
              </span>
            }
            label={
              <Text type="body" weight="medium" maxLines={1}>
                {artifact.scene.title}
              </Text>
            }
            description={
              <span className={styles.detail}>
                <Text type="supporting" color="secondary" maxLines={1}>
                  {turn.utterance}
                </Text>
                <span className={styles.meta}>
                  <Text type="supporting" color="secondary">
                    {MODULE_LABEL[artifact.module] ?? artifact.module} · v{version}
                  </Text>
                  <StatusDot variant={isMonitor ? 'error' : 'success'} label={isMonitor ? 'Alert' : 'Ready'} />
                  <Text type="supporting" color="secondary">
                    {isMonitor ? 'Alert' : 'Ready'}
                  </Text>
                </span>
              </span>
            }
          />
        );
      })}
    </List>
  );
}
