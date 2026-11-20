import { useMemo } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import type { LiveNewsItem } from '../../contracts/liveData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { groupNewsByDay } from '../../engine/liveData/newsDays';
import { enrichNews } from '../../engine/liveData/newsEnrichment';
import { LiveNewsRow } from './LiveNewsRow';
import feedStyles from './MarketPulseFeed.module.css';

interface LiveNewsListProps {
  items: LiveNewsItem[];
  // The live assets a headline can be tagged with; empty means no tags.
  assets: MarketAsset[];
  // False inside a Panel, which already draws the surface and outline.
  isFramed?: boolean;
}

const countLabel = (count: number) => (count === 1 ? '1 item' : `${count} items`);

// Live headlines in the demo Market Pulse feed layout (MarketPulseFeed's own
// pane, day header and hairlines, reused): one pane per day, newest first.
export function LiveNewsList({ items, assets, isFramed = true }: LiveNewsListProps) {
  const days = useMemo(() => groupNewsByDay(enrichNews(items, assets), (row) => row.item.publishedAt, new Date()), [items, assets]);
  return (
    <div className={feedStyles.feed}>
      {days.map((day) => {
        const content = (
          <>
            <header className={feedStyles.groupHeader}>
              <Text type="supporting" color="secondary">
                {day.label}
              </Text>
              <Text type="supporting" color="secondary">
                {countLabel(day.rows.length)}
              </Text>
            </header>
            {day.rows.map((row) => (
              <div key={row.item.id} className={feedStyles.item}>
                <LiveNewsRow row={row} />
              </div>
            ))}
          </>
        );
        return isFramed ? (
          <Card key={day.label} variant="default" padding={0} className={`panelFlat ${feedStyles.pane ?? ''}`}>
            {content}
          </Card>
        ) : (
          <div key={day.label}>{content}</div>
        );
      })}
    </div>
  );
}
