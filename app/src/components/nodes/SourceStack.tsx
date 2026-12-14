import { Avatar } from '@astryxdesign/core/Avatar';
import { AvatarGroup } from '@astryxdesign/core/AvatarGroup';
import { Popover } from '@astryxdesign/core/Popover';
import { Text } from '@astryxdesign/core/Text';
import type { ThinkingStepSource } from '../../contracts/thinking';
import { mockSourceLogoSrc } from '../../contracts/sourceLogos';
import styles from './SourceStack.module.css';

// 2026-12-05 (direct order): a card's citations as stacked publisher icons
// and a count ("6 sources"), not a row of headline-length chips. The count
// opens the full list, so no source is lost to the summary.

const MAX_ICONS = 4;
const POPOVER_WIDTH = 360;
const WEB_LINK = /^https?:\/\//;

const countLabel = (count: number) => (count === 1 ? '1 source' : `${count} sources`);

function SourceIcon({ source }: { source: ThinkingStepSource }) {
  const iconSrc = source.iconUrl ?? mockSourceLogoSrc(source.name);
  return iconSrc === undefined ? <Avatar name={source.name} /> : <Avatar src={iconSrc} name={source.name} />;
}

function SourceRow({ source }: { source: ThinkingStepSource }) {
  const heading = source.title ?? source.name;
  const publisher = source.title !== undefined && source.title !== source.name ? source.name : undefined;
  const body = (
    <>
      <span className={styles.icon}>
        <SourceIcon source={source} />
      </span>
      <span className={styles.meta}>
        <Text type="supporting" weight="medium" maxLines={2} className={styles.title}>
          {heading}
        </Text>
        {publisher !== undefined && (
          <Text type="supporting" color="secondary" maxLines={1} className={styles.publisher}>
            {publisher}
          </Text>
        )}
      </span>
    </>
  );
  return WEB_LINK.test(source.ref) ? (
    <a className={styles.item} href={source.ref} target="_blank" rel="noreferrer" title={heading}>
      {body}
    </a>
  ) : (
    <div className={styles.item} title={heading}>
      {body}
    </div>
  );
}

// One icon per publisher: six Reuters stories stack as one Reuters icon, while the count still says six.
function distinctPublishers(sources: ThinkingStepSource[]): ThinkingStepSource[] {
  const byPublisher = new Map<string, ThinkingStepSource>();
  for (const source of sources) {
    const key = source.iconUrl ?? source.name;
    if (!byPublisher.has(key)) byPublisher.set(key, source);
  }
  return [...byPublisher.values()];
}

export function SourceStack({ sources }: { sources: ThinkingStepSource[] }) {
  const label = countLabel(sources.length);
  const icons = distinctPublishers(sources).slice(0, MAX_ICONS);
  return (
    <Popover
      label="Sources"
      placement="below"
      alignment="start"
      width={POPOVER_WIDTH}
      content={
        <ul className={styles.list}>
          {sources.map((source) => (
            <li key={`${source.name}:${source.ref}`}>
              <SourceRow source={source} />
            </li>
          ))}
        </ul>
      }
    >
      {(trigger) => (
        <button {...trigger} type="button" className={styles.trigger}>
          <AvatarGroup size="xsmall" aria-hidden>
            {icons.map((source) => (
              <SourceIcon key={`${source.name}:${source.ref}`} source={source} />
            ))}
          </AvatarGroup>
          <Text type="supporting" color="secondary" className={styles.count}>
            {label}
          </Text>
        </button>
      )}
    </Popover>
  );
}
