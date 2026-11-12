import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import { MarketPulseCard, type MarketPulseItem } from './MarketPulseCard';
import styles from './MarketPulseFeed.module.css';
import animatedItemStyles from './AnimatedListItem.module.css';

interface MarketPulseFeedProps {
  items: MarketPulseItem[];
  isInvestigated: (item: MarketPulseItem) => boolean;
  onSelect: (item: MarketPulseItem) => void;
}

// Relative to the session, not a baked-in date: items carry `daysAgo`, so
// "Today"/"Yesterday" stay true whenever the page is opened.
function dayLabel(daysAgo: number): string {
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function groupByDay(items: MarketPulseItem[]): { daysAgo: number; items: MarketPulseItem[] }[] {
  const days = [...new Set(items.map((item) => item.daysAgo))].sort((a, b) => a - b);
  return days.map((daysAgo) => ({
    daysAgo,
    items: items.filter((item) => item.daysAgo === daysAgo).sort((a, b) => b.time.localeCompare(a.time)),
  }));
}

// One pane per day (direct order, 2026-11-06; layout reference: a "What's
// happening" event feed), hairline-separated inside each. Newest day first.
// Panes are spaced by the ratified page-section gap (--space-16).
// Rows cascade in on Discover's stagger (2026-11-09, direct order), one
// running index across every day so the feed reads top to bottom as a
// single sequence. className + --item-index on the row itself, not the
// AnimatedListItem wrapper: a wrapper div would break `.item + .item`'s
// hairline (same reason as WatchlistPage.tsx).
export function MarketPulseFeed({ items, isInvestigated, onSelect }: MarketPulseFeedProps) {
  const groups = groupByDay(items);
  const firstIndexOfGroup = groups.map((_, groupIndex) => groups.slice(0, groupIndex).reduce((count, group) => count + group.items.length, 0));
  return (
    <div className={styles.feed}>
      {groups.map((group, groupIndex) => (
        <Card key={group.daysAgo} variant="default" padding={0} className={`panelFlat ${styles.pane}`}>
          <header className={styles.groupHeader}>
            <Text type="supporting" color="secondary">
              {dayLabel(group.daysAgo)}
            </Text>
            <Text type="supporting" color="secondary">
              {group.items.length === 1 ? '1 item' : `${group.items.length} items`}
            </Text>
          </header>
          {group.items.map((item, itemIndex) => (
            <div
              key={item.id}
              className={`${styles.item} ${animatedItemStyles.animatedItem}`}
              style={{ '--item-index': (firstIndexOfGroup[groupIndex] ?? 0) + itemIndex } as React.CSSProperties}
            >
              <MarketPulseCard item={item} isInvestigated={isInvestigated(item)} onSelect={() => onSelect(item)} />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}
