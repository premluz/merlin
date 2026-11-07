import { useEffect, useMemo, useRef, useState } from 'react';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection, SideNavCollapseButton } from '@astryxdesign/core/SideNav';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { usePageStore, type Page } from '../../engine/stores/pageStore';
import { buildThreads, type ThreadSummary } from '../../engine/threads';
import { reopenThread } from '../../engine/openThread';
import { NotificationBell } from './NotificationBell';
import { ProfileMenu } from './ProfileMenu';
import { RecentSection } from './RecentSection';
import { BrandMark } from './BrandMark';
import { useNotAvailable } from './useNotAvailable';
import { config } from '../../config';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { Kbd } from '@astryxdesign/core/Kbd';
import { NAV_ITEMS, PlusIcon, SETTINGS_ITEM } from './sidebarNavItems';
import { useCommandMenuStore } from '../../engine/stores/commandMenuStore';
import { startNewInvestigation } from '../../engine/newInvestigation';
import styles from './Sidebar.module.css';



// Primary app navigation (Phase 8H — supersedes Phase 8C's turn-history
// sidebar; Phase 8I adds Market Pulse). Names PLACES, not turns: New
// investigation is the first item in the same list as the five pages —
// not a separate topContent slot, which read as a disconnected control
// floating above a gap rather than a peer of Entities/Watchlist/etc.
// RecentSection (its own file) follows, then a two-section footer
// (collapse toggle above, avatar+notifications below — see the SideNav
// props below for why both live in `footer` now) pinned outside the
// scrollable area via Astryx's own SideNav footer mechanism so none of it
// can scroll out of view regardless of how much Recent content exists
// above.
//
// Investigation threading order: Recent is now the thread switcher, one
// row per investigation (buildThreads), not one row per turn. Selection
// and "New investigation" are both keyed directly off
// sessionStore.activeThreadId — see RecentSection's own comment for why
// this retires the earlier suppression-flag approach entirely rather
// than adding another special case to it.
// displayedPage: the page actually on screen (Frame's useHomeToPageSequence
// holds it back while Home fades out), so the auto-collapse below lands at
// the swap instead of shifting Home's content sideways before it has faded.
export function Sidebar({ displayedPage }: { displayedPage: Page }) {
  const [isCollapsed, setIsCollapsed] = useState(!config.sidebar.expanded);

  const turns = useSessionStore((state) => state.turns);
  const activeThreadId = useSessionStore((state) => state.activeThreadId);
  const isStackOpen = useArtifactStore((state) => state.isStackOpen);
  const hasArtifacts = useArtifactStore((state) => Object.keys(state.artifacts).length > 0);
  const page = usePageStore((state) => state.page);
  const setPage = usePageStore((state) => state.setPage);
  const setCommandMenuOpen = useCommandMenuStore((state) => state.setOpen);
  const notAvailable = useNotAvailable();
  const livePages: readonly Page[] = config.prototype.livePages;

  // Auto-collapse on a page pane or the artifact pane opening (direct
  // feedback, 2026-08-17: "when one of page panes open and when artifacts
  // pane is being opened then nav should collapse automatically") —
  // rising-edge only, not a continuous lock: the user can still manually
  // re-expand via the existing collapse button afterward (confirmed via
  // AskUserQuestion). "Page pane open" = any non-Home page, matching this
  // app's own place-vs-artifact routing law (node-vocabulary.md's Shell
  // section); Home itself is the investigation surface, not a "page
  // pane."
  //
  // TWO SEPARATE rising edges, not one shared boolean (fixed 2026-08-18,
  // direct feedback: navigating to Portfolio correctly collapsed the nav,
  // manually re-expanding it, then opening an artifact from that SAME
  // page did NOT collapse it again). The original single
  // `page !== 'home' || (isStackOpen && hasArtifacts)` OR'd both triggers
  // into one combined flag — once page navigation had already driven it
  // true, the artifact trigger firing later couldn't produce its own
  // rising edge (the combined flag was already true, so "true and
  // previously false" never re-evaluated for the second, independent
  // cause). Each trigger now gets its own boolean and its own prevRef, so
  // a manual re-expand followed by EITHER trigger firing again
  // (independently) re-collapses the nav.
  const isPagePane = displayedPage !== 'home';
  const isArtifactPane = isStackOpen && hasArtifacts;
  const prevIsPagePane = useRef(isPagePane);
  const prevIsArtifactPane = useRef(isArtifactPane);
  useEffect(() => {
    if ((isPagePane && !prevIsPagePane.current) || (isArtifactPane && !prevIsArtifactPane.current)) {
      setIsCollapsed(true);
    }
    prevIsPagePane.current = isPagePane;
    prevIsArtifactPane.current = isArtifactPane;
  }, [isPagePane, isArtifactPane]);

  const threads = useMemo(() => buildThreads(turns).slice(0, config.recent.count), [turns]);

  // Shared with the command menu — see engine/newInvestigation.ts.
  const newInvestigation = startNewInvestigation;

  // A Recent row is a link to the investigation, not just its artifact —
  // opening one must land back on Home; reopenThread (shared with
  // InvestigationsPage) handles which thread/artifact becomes current.
  function openThread(thread: ThreadSummary) {
    setPage('home');
    reopenThread(thread);
  }

  return (
    <SideNav
      // hasButton:false suppresses Astryx's own auto-injected collapse
      // button (which always renders paired with `footerIcons`, per its
      // source) — direct feedback wants the collapse control in its OWN
      // section, above the avatar+notification row, not paired with
      // either. SideNavCollapseButton supports exactly this: "Place
      // inside SideNav (reads context) or outside (pass handleRef)" —
      // placed manually inside `footer` below, reading context, no
      // handleRef needed since it's still inside this SideNav.
      collapsible={{ isCollapsed, onCollapsedChange: setIsCollapsed, hasButton: false }}
      className={isCollapsed ? `${styles.nav ?? ''} ${styles.collapsed ?? ''}` : (styles.nav ?? '')}
      header={<SideNavHeading icon={<BrandMark isCollapsed={isCollapsed} />} heading="Merlin" />}
      footer={
        <div className={styles.footerStack}>
          <div className={styles.collapseSection}>
            <SideNavCollapseButton />
          </div>
          <SideNavItem
            label={SETTINGS_ITEM.label}
            icon={SETTINGS_ITEM.icon}
            isSelected={page === SETTINGS_ITEM.page}
            onClick={() => setPage(SETTINGS_ITEM.page)}
          />
          <div className={isCollapsed ? styles.footerRowCollapsed : styles.footerRow}>
            <ProfileMenu isCollapsed={isCollapsed} onNewInvestigation={newInvestigation} />
            <NotificationBell />
          </div>
        </div>
      }
    >
      <SideNavSection title="Places" isHeaderHidden>
        <SideNavItem
          label="Search"
          icon={<MagnifyingGlassIcon width={16} height={16} />}
          endContent={<Kbd keys="mod+k" className={`${styles.searchShortcut} ${styles.searchShortcutGhost}`} />}
          data-testid="sidebar-search-item"
          onClick={() => setCommandMenuOpen(true)}
          isSelected={false}
        />
        <SideNavItem
          label="New investigation"
          icon={<PlusIcon width={16} height={16} />}
          onClick={newInvestigation}
          isSelected={page === 'home' && activeThreadId === null}
        />
        {NAV_ITEMS.map((item) => (
          <SideNavItem
            key={item.page}
            label={item.label}
            icon={item.icon}
            isSelected={page === item.page}
            onClick={() => (livePages.includes(item.page) ? setPage(item.page) : notAvailable())}
          />
        ))}
      </SideNavSection>

      <RecentSection
        isCollapsed={isCollapsed}
        threads={threads}
        page={page}
        activeThreadId={activeThreadId}
        onOpenThread={openThread}
      />
    </SideNav>
    
  );
}
