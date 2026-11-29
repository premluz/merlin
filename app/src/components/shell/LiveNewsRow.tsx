import { Avatar } from '@astryxdesign/core/Avatar';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { VStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import type { EnrichedNewsItem } from '../../engine/liveData/newsEnrichment';
import { NewsAssetTag } from './NewsAssetTag';
import pulseStyles from './MarketPulseCard.module.css';
import styles from './LiveNewsList.module.css';

const TIME_LOCALE = 'en-GB';
const SUMMARY_MAX_LINES = 2;
const NEW_TAB = '_blank';

const timeOf = (publishedAt: string) => new Date(publishedAt).toLocaleTimeString(TIME_LOCALE, { hour: '2-digit', minute: '2-digit' });

// A live headline in the demo Market Pulse row layout (MarketPulseCard's own
// grid and chrome-free hover, reused): source | time | story. The whole row
// opens the article; the assets the headline names sit under the story.
export function LiveNewsRow({ row }: { row: EnrichedNewsItem }) {
  const { item, headline, summary, source, tags } = row;
  return (
    <ClickableCard label={headline} variant="default" className={`cardPad ${pulseStyles.row ?? ''}`} padding={4} href={item.url} target={NEW_TAB}>
      <div className={pulseStyles.grid}>
        <VStack gap={2} className={pulseStyles.entities}>
          {source !== undefined && (
            <>
              <div className={`${pulseStyles.stack ?? ''} ${styles.logo ?? ''}`}>
                {source.logoUrl !== undefined ? <Avatar size="small" src={source.logoUrl} name={source.name} alt="" /> : <Avatar size="small" name={source.name} alt="" />}
              </div>
              <Text type="supporting" color="secondary" maxLines={1}>
                {source.name}
              </Text>
            </>
          )}
        </VStack>
        <Text type="supporting" color="secondary" hasTabularNumbers className={pulseStyles.time}>
          {timeOf(item.publishedAt)}
        </Text>
        <VStack gap={2} className={pulseStyles.body}>
          <Text type="body" weight="medium">
            {headline}
          </Text>
          {summary !== undefined && (
            <Text type="body" color="secondary" maxLines={SUMMARY_MAX_LINES}>
              {summary}
            </Text>
          )}
          {tags.length > 0 && (
            <div className={styles.tags}>
              {tags.map((tag) => (
                <NewsAssetTag key={tag.id} tag={tag} />
              ))}
            </div>
          )}
        </VStack>
      </div>
    </ClickableCard>
  );
}
