import type { ReactNode } from 'react';
import { Text } from '@astryxdesign/core/Text';
import type { PageWidth } from '../../engine/stores/settingsStore';
import styles from './PaneTitleBar.module.css';

const INNER_WIDTH_CLASS: Record<PageWidth, string> = {
  full: '',
  wide: styles.contained ?? '',
  reading: `${styles.contained ?? ''} ${styles.reading ?? ''}`,
};

interface PaneTitleBarProps {
  title?: ReactNode;
  /* Fully custom title block (2026-08-19, direct feedback: "title of
     entity detail should be only the one pane title... move logo to the
     left of pane title and under it move ticker") — `title` alone always
     renders through .title's single-line/ellipsis Text wrapper, correct
     for the plain-string case every existing consumer (Home, the generic
     page bar, ArtifactStack) uses, but wrong for a caller that needs its
     OWN two-line layout (name + a subline underneath, here a ticker
     symbol) — wrapping that composed node in another Text plus forcing
     white-space:nowrap on the whole block would clip or double-wrap it.
     `titleContent`, when given, replaces `title` entirely and renders
     raw, unwrapped, inside the same startGroup slot — the caller owns
     its own typography and truncation. Mutually exclusive with `title`;
     `titleContent` wins if both are somehow passed. */
  titleContent?: ReactNode;
  /* 'body' for a pane whose title is a label for its content, not a page
     heading — the artifact pane (2026-10-25, direct order). Default 'large'. */
  titleSize?: 'large' | 'body';
  startContent?: ReactNode;
  endContent?: ReactNode;
  /* Sits between the two ends, centred on the bar (Entity Detail's section
     tabs, 2026-11-07, direct order: "logo, tabs, watchlist — 3 cols"). Turns
     the bar into three columns so the centre stays centred whatever the ends'
     widths; the ends give up space first. */
  centerContent?: ReactNode;
  /* Matches PageShell's active page width so titles, tabs and header actions
     align with the page body below while the sticky fade gradient stays full-width. */
  pageWidth?: PageWidth;
}

// Reusable pane title bar (direct order, 2026-07-29) — the one shared
// component behind every full-row-width bar in the workbench (Home,
// every place page) AND, as of 2026-08-02, every page's own pane title
// (PageShell.tsx), AND, as of 2026-08-04, the artifact pane's own header
// (ArtifactStack.tsx — direct feedback: "artifacts pane header should
// also have gradient like page panes... should be a comp, with optional
// icon buttons in front of title (like back) and right hand side").
// `startContent` is that back-button slot — optional, rendered before
// the title in the same flex row, sharing .startGroup's min-width:0 with
// the title so long titles truncate (direct feedback, same order: "...
// truncated if no room, not breaking in 2 lines") instead of wrapping or
// pushing endContent's icons out. `title` itself optional (direct
// feedback, 2026-08-02: page titles moved out of WorkbenchTitleBar.tsx's
// top bar into each page's own pane — the top bar now renders this same
// component with no title, icons only) — omits the Text node entirely
// rather than rendering an empty one. See WorkbenchTitleBar.tsx for the
// icon-only composition, PageShell.tsx for the per-page title
// composition, and ArtifactStack.tsx for the back-button composition.
export function PaneTitleBar({ title, titleContent, titleSize = 'large', startContent, endContent, centerContent, pageWidth = 'full' }: PaneTitleBarProps) {
  const innerClass = [styles.inner, centerContent != null ? styles.withCenter : '', INNER_WIDTH_CLASS[pageWidth]]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.root}>
      <div className={innerClass}>
        <div className={styles.startGroup}>
          {startContent}
          {titleContent != null
            ? titleContent
            : title != null && (
                // One step up from label/body's shared 14px tier (direct
                // feedback, 2026-08-02: "1 scale larger than currently") —
                // large is the next distinct size in Astryx's built-in Text
                // scale, 17px. display:block + .title's own overflow rules are
                // what make truncation possible; Text alone doesn't clip.
                <Text
                  type={titleSize}
                  weight={titleSize === 'large' ? 'semibold' : 'medium'}
                  display="block"
                  className={styles.title}
                >
                  {title}
                </Text>
              )}
        </div>
        {centerContent != null && <div className={styles.centerContent}>{centerContent}</div>}
        {endContent && <div className={styles.endContent}>{endContent}</div>}
      </div>
    </div>
  );
}
