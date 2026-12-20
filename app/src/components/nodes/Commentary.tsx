import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { Timestamp } from '@astryxdesign/core/Timestamp';
import type { CommentaryProps } from '../../contracts/props/commentary';
import { AiMark } from './AiMark';
import { SourceStack } from './SourceStack';
import styles from './Commentary.module.css';

// Phase 37 (2026-12-05): one commentary component for every place a number
// needs interpreting. The prose takes the voice face (principle 2, extended to
// this node by the Phase 37 order); what it was written from sits below as
// the source stack. A summary is a whole AI section, so its mark belongs
// beside the section's title, which the caller owns.

function Footer({ sources, updatedAt, status }: CommentaryProps) {
  const staleSince = status === 'stale' ? updatedAt : undefined;
  if (sources === undefined && staleSince === undefined) return null;
  return (
    <div className={styles.footer}>
      {staleSince !== undefined && (
        <Text type="supporting" color="secondary" display="block">
          Commentary is from <Timestamp value={staleSince} format="time" />, the data has updated since
        </Text>
      )}
      {sources !== undefined && <SourceStack sources={sources} />}
    </div>
  );
}

// The mark sits on its own line above the note, not before its first word (2026-12-05).
function Prose({ text, isStale }: { text: string; isStale: boolean }) {
  return (
    <div className={styles.prose}>
      <AiMark />
      <Text type="body" display="block" className={isStale ? `${styles.voice} ${styles.stale}` : styles.voice}>
        {text}
      </Text>
    </div>
  );
}

function formatPillDelta(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

function Summary({ points }: { points: NonNullable<CommentaryProps['points']> }) {
  return (
    <div>
      {points.map((point, index) => {
        const hasActions = (point.entities !== undefined && point.entities.length > 0) || point.exploreQuery !== undefined;
        return (
          <Collapsible key={point.headline} trigger={<Text type="body" weight="medium">{point.headline}</Text>} defaultIsOpen={index === 0}>
            <div className={styles.pointBody}>
              <Text type="body" color="secondary" className={styles.voice}>
                {point.body}
              </Text>
              {hasActions && (
                <div className={styles.pointActions}>
                  <div className={styles.entityPills}>
                    {(point.entities ?? []).map((entity) => (
                      <button key={entity.id} type="button" className={styles.entityPill} data-entity-id={entity.id}>
                        <span className={styles.pillSymbol}>{entity.symbol}</span>
                        {entity.deltaPercent !== undefined && (
                          <span className={entity.deltaPercent > 0 ? styles.pillUp : entity.deltaPercent < 0 ? styles.pillDown : styles.pillFlat}>
                            {formatPillDelta(entity.deltaPercent)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  {point.exploreQuery !== undefined && (
                    <button type="button" className={styles.exploreLink} data-explore-query={point.exploreQuery}>
                      Explore in chat →
                    </button>
                  )}
                </div>
              )}
            </div>
          </Collapsible>
        );
      })}
    </div>
  );
}

function Generating({ agent }: { agent: string }) {
  return (
    <div className={styles.root} role="status" aria-label={`${agent} is writing commentary`}>
      <Skeleton className={styles.lineLong} />
      <Skeleton className={styles.lineShort} />
    </div>
  );
}

export function Commentary(props: CommentaryProps) {
  const { variant, agent, text, points, link } = props;
  const status = props.status ?? 'ready';
  if (variant === 'quiet') {
    return text === undefined ? null : <Text type="supporting" color="secondary" display="block">{text}</Text>;
  }
  if (status === 'generating') return <Generating agent={agent} />;
  if (status === 'no-source') {
    return (
      <Text type="supporting" color="secondary" display="block">
        No commentary: there is no live source for this yet.
      </Text>
    );
  }
  const isStale = status === 'stale';
  return (
    <div className={variant === 'finding' ? `${styles.root} ${styles.finding}` : styles.root}>
      {variant === 'summary' && points !== undefined && <Summary points={points} />}
      {variant !== 'summary' && text !== undefined && <Prose text={text} isStale={isStale} />}
      {link !== undefined && (
        <button type="button" className={styles.link} data-view-target={link.target}>
          {link.label}
        </button>
      )}
      <Footer {...props} />
    </div>
  );
}
