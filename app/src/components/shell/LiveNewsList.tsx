import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import type { LiveNewsItem } from '../../contracts/liveData';
import styles from './LiveNewsList.module.css';

const SEPARATOR = ' · ';

// The wire value is an ISO instant; an unparseable one is shown verbatim so a
// bad upstream stamp stays visible instead of reading "Invalid Date".
function formatPublished(publishedAt: string): string {
  const parsed = new Date(publishedAt);
  return Number.isNaN(parsed.getTime()) ? publishedAt : parsed.toLocaleDateString();
}

export function LiveNewsList({ items }: { items: LiveNewsItem[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id} className={styles.item}>
          <Link href={item.url} isExternalLink>
            {item.headline}
          </Link>
          <Text type="supporting" color="secondary">
            {[item.publisher, formatPublished(item.publishedAt)].filter((part) => part !== undefined).join(SEPARATOR)}
          </Text>
          {item.summary !== undefined && <Text type="supporting">{item.summary}</Text>}
        </li>
      ))}
    </ul>
  );
}
