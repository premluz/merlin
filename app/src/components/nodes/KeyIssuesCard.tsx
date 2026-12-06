import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Icon } from '@astryxdesign/core/Icon';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { KeyIssuesCardProps } from '../../contracts/props/key-issues-card';
import { SourceStack } from './SourceStack';
import glowStyles from '../../theme/glow.module.css';
import { TriangleDownIcon } from './TriangleDownIcon';
import { TriangleUpIcon } from './TriangleUpIcon';
import styles from './KeyIssuesCard.module.css';

// "What are the live, contested arguments for and against this asset
// right now, and who's making them?" (node-vocabulary.md, Phase 21) — a
// named topic with a bullish case and a bearish case read side by side,
// each independently sourced. Facts/reasoning register, never Merlin's
// own recommendation — same boundary analyst-consensus holds for
// third-party sentiment. First topic starts expanded, the rest
// collapsed (Collapsible's own defaultIsOpen), matching the reference.
//
// Bullish/bearish badges (icon + title, red/green) — direct feedback,
// 2026-08-15, superseding this file's own earlier ruling the same
// session (--viz-1/--viz-4, chosen specifically to AVOID red/green
// after --viz-1/--viz-2 read as literal good/bad framing): the architect
// re-confirmed red/green explicitly this round, so this is the second,
// now-standing exception to principle 8's default ban — same register as
// TrendChart's own --delta-up/--delta-down line color, not a silent
// reversal. Astryx Badge's non-semantic `green`/`red` palette variants
// (not `success`/`error`, which would layer on unwanted tone semantics
// beyond "which side of the argument") pair an up/down triangle
// with the "Bullish"/"Bearish" label as one unit. Each pane also gets its
// own subtle top-left glow matching its badge color — glow.module.css's
// existing primitive, reused (its own gate required proving reuse
// outside TradableAsset's TrendChart, its first consumer). The bottom
// glow (.bottomWide, added 2026-08-16) was removed 2026-11-06, direct
// feedback: "bullish bearish remove glow bottom". --glow-strength set to
// --tint-subtle on both panes (2026-08-18 sweep, direct feedback: "all
// gradients... key issues, bullish, bearish... should be subtle, we
// added that scale") — this file was cited by name as still on
// glow.module.css's own --tint-strong default when that token was first
// introduced (2026-08-17); now matches TrendChart's own strength.
// Glow position moved top-left → bottom (2026-11-12, direct order: "bottom
// highlight of the pane, bottom glow, not the top-left corner") — this
// reverses the 2026-11-06 removal noted above; the panes now light from
// the same edge as the trend chart and every glowing Panel.
type Issue = KeyIssuesCardProps['issues'][number];

function IssueBody({ issue }: { issue: Issue }) {
  return (
    <div className={styles.issueBody}>
      <div
        className={`${styles.viewColumn} ${styles.bullish} ${glowStyles.root} ${glowStyles.bottom} ${glowStyles.clipped}`}
      >
        <div className={glowStyles.content}>
          <Badge variant="green" icon={<Icon icon={TriangleUpIcon} size="xsm" />} label="Bullish" />
          <Text type="body">{issue.bullishView.text}</Text>
          <div className={styles.sourceRow}>
            <SourceStack sources={issue.bullishView.sources} />
          </div>
        </div>
      </div>
      <div
        className={`${styles.viewColumn} ${styles.bearish} ${glowStyles.root} ${glowStyles.bottom} ${glowStyles.clipped}`}
      >
        <div className={glowStyles.content}>
          <Badge variant="red" icon={<Icon icon={TriangleDownIcon} size="xsm" />} label="Bearish" />
          <Text type="body">{issue.bearishView.text}</Text>
          <div className={styles.sourceRow}>
            <SourceStack sources={issue.bearishView.sources} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function KeyIssuesCard({ title, issues }: KeyIssuesCardProps) {
  if (issues.length === 0) {
    return <EmptyState title="No key issues" description="No contested topics authored for this asset." />;
  }

  // One topic has nothing to fold away, so it is shown open, without the accordion (2026-12-05).
  const single = issues.length === 1 ? issues[0] : undefined;
  return (
    <div className={styles.root}>
      {title && <Text type="label">{title}</Text>}
      {single !== undefined ? (
        <div className={styles.single}>
          <Text type="body" weight="medium">
            {single.topic}
          </Text>
          <IssueBody issue={single} />
        </div>
      ) : (
        issues.map((issue, index) => (
          <Collapsible key={issue.topic} trigger={<Text type="body" weight="medium">{issue.topic}</Text>} defaultIsOpen={index === 0}>
            <IssueBody issue={issue} />
          </Collapsible>
        ))
      )}
    </div>
  );
}
