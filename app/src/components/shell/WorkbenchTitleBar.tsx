import { useMemo } from 'react';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { type Page } from '../../engine/stores/pageStore';
import { PaneTitleBar } from './PaneTitleBar';
import { ArtifactStackControl } from './ArtifactStackControl';
import { ChatPaneControl } from './ChatPaneControl';
import { TopBarBreadcrumb } from './TopBarBreadcrumb';
import { DataModeSwitch } from './DataModeSwitch';
import { TopBarSearch } from './TopBarSearch';
import styles from './WorkbenchTitleBar.module.css';

// Rendered once in Frame.tsx as the full-row-width sibling above the pane
// row, for every page. Icon-only for every place page (direct feedback,
// 2026-08-02: page titles moved out of this top bar into each page's own
// pane — PageShell.tsx's own PaneTitleBar, styled like the artifact
// pane's title — so this bar now carries only the chat/artifacts toggles
// that need to stay full-row-width regardless of which page is open).
// entity-detail's Watch button moved the same way, into
// EntityDetailPage.tsx's own titleEndContent. Home is the one exception,
// left untouched: it isn't a PageShell page (no static title, no pane of
// its own — LandingState or TranscriptAndComposer directly), and its
// title is live investigation state, not a page label.
export function WorkbenchTitleBar({ page }: { page: Page }) {
  const openArtifactId = useArtifactStore((state) => state.openArtifactId);
  const artifacts = useArtifactStore((state) => state.artifacts);
  const activeThreadId = useSessionStore((state) => state.activeThreadId);
  const turns = useSessionStore((state) => state.turns);

  const activeThreadTurns = useMemo(() => turns.filter((turn) => turn.threadId === activeThreadId), [turns, activeThreadId]);

  if (page === 'home') {
    const activeTitle =
      (openArtifactId && artifacts[openArtifactId]?.scene.title) ??
      activeThreadTurns[activeThreadTurns.length - 1]?.utterance ??
      'New investigation';
    return (
      <div className={styles.root}>
        <PaneTitleBar
          titleContent={<TopBarBreadcrumb page={page} homeTitle={activeTitle} />}
          centerContent={<TopBarSearch />}
          endContent={
            <>
              <DataModeSwitch />
              <ArtifactStackControl />
            </>
          }
        />
      </div>
    );
  }

  // Every other page carries a breadcrumb of where you are (2026-10-25,
  // direct order) — page titles still live large in each page's own pane.
  return (
    <div className={styles.root}>
      <PaneTitleBar
        titleContent={<TopBarBreadcrumb page={page} homeTitle="" />}
        centerContent={<TopBarSearch />}
        endContent={
          <>
            <DataModeSwitch />
            <ArtifactStackControl />
            <ChatPaneControl />
          </>
        }
      />
    </div>
  );
}
