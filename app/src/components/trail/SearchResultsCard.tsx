import { Card } from '@astryxdesign/core/Card';
import { List } from '@astryxdesign/core/List';
import { ListItem } from '@astryxdesign/core/List';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Text } from '@astryxdesign/core/Text';
import type { WebResult } from '../../contracts/thinking';
import quietTag from '../shell/QuietTag.module.css';
import styles from './SearchResultsCard.module.css';

// Web-search results card (direct order, 2026-08-10), search-kind steps
// only. Wholly separate from SourceChip/`sources` (internal system
// provenance, unchanged — node-vocabulary.md's "identical everywhere"
// chip law stays intact) — this renders external web results, never a
// provenance chip. The logo is the publisher's icon when the engine
// supplied one; Avatar falls back to its own initials (token-driven
// palette) when there is none or it fails to load. The card grows to fit
// its rows (no fixed height, so no row is ever cut in half), and the rows
// arrive one after another on the table stagger (see the stylesheet).
export function SearchResultsCard({ results }: { results: WebResult[] }) {
  if (results.length === 0) return null;

  return (
    <Card padding={2} variant="muted" {...(styles.card ? { className: styles.card } : {})}>
      <div className={styles.header}>
        <span className={quietTag.tag}>{`${results.length} results`}</span>
      </div>
      <List density="compact" hasDividers {...(styles.list ? { className: styles.list } : {})}>
        {results.map((result) => (
          <ListItem
            key={result.id}
            startContent={
              result.logoUrl !== undefined ? (
                <Avatar name={result.domain} size="xsmall" src={result.logoUrl} alt="" />
              ) : (
                <Avatar name={result.domain} size="xsmall" />
              )
            }
            label={result.title}
            endContent={
              <Text type="supporting" color="secondary">
                {result.domain}
              </Text>
            }
          />
        ))}
      </List>
    </Card>
  );
}
