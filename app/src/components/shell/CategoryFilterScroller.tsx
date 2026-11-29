import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { Text } from '@astryxdesign/core/Text';
import { useScrollOverflow } from '@astryxdesign/core/hooks';
import { CATEGORY_LABELS } from '../../engine/assetDiscoveryMock';
import styles from './CategoryFilterScroller.module.css';

const ALL_CATEGORY = 'all';

interface CategoryFilterScrollerProps {
  categories: string[];
  category: string;
  onChange: (value: string) => void;
  /** Rows per category (key `all` for the whole set), shown after each label; omit for no counts. */
  counts?: Record<string, number> | null;
}

function Count({ counts, value }: { counts: Record<string, number> | null | undefined; value: string }) {
  if (counts === null || counts === undefined) return null;
  return (
    <Text type="supporting" color="secondary" hasTabularNumbers className={styles.count ?? ''}>
      {counts[value] ?? 0}
    </Text>
  );
}

// Discover's category filter, shared with the Screener (2026-11-29, direct
// order: "screener tabs should be same as on explore"). Horizontally
// scrollable with fade edges (useScrollOverflow, Astryx's own hook for this
// job, as Carousel uses it) since ToggleButtonGroup has no overflow handling
// and the category list can exceed the pane's width (2026-08-18: "equity"
// was cut off entirely at a realistic pane width before this).
export function CategoryFilterScroller({ categories, category, onChange, counts }: CategoryFilterScrollerProps) {
  const { scrollRef, overflowStart, overflowEnd } = useScrollOverflow();
  return (
    <div className={styles.wrapper}>
      <div className={styles.scrollRow} ref={scrollRef}>
        <ToggleButtonGroup label="Filter assets by category" type="single" value={category} onChange={(value) => onChange(value ?? ALL_CATEGORY)}>
          <ToggleButton value={ALL_CATEGORY} label="All">
            All
            <Count counts={counts} value={ALL_CATEGORY} />
          </ToggleButton>
          {categories.map((cat) => (
            <ToggleButton key={cat} value={cat} label={CATEGORY_LABELS[cat] ?? cat}>
              {CATEGORY_LABELS[cat] ?? cat}
              <Count counts={counts} value={cat} />
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>
      {overflowStart && <div className={styles.fadeStart} />}
      {overflowEnd && <div className={styles.fadeEnd} />}
    </div>
  );
}
