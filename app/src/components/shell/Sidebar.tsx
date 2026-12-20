import { useEffect, useMemo, useRef, useState } from 'react';
import { SideNav, SideNavHeading, SideNavItem, SideNavSection, SideNavCollapseButton } from '@astryxdesign/core/SideNav';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { usePageStore, type Page } from '../../engine/stores/pageStore';
import { buildThreads, type ThreadSummary } from '../../engine/threads';
import { reopenThread } from '../../engine/openThread';
import { NotificationBell } from './NotificationBell';
import { ProfileMenu } from './ProfileMenu';
import { RecentSection } from './RecentSection';
import { BrandMark } from './BrandMark';
import { BrandHomeLink } from './BrandHomeLink';
import { useNotAvailable } from './useNotAvailable';
import { config } from '../../config';
import { HomeIcon } from '@heroicons/react/24/outline';
import { NAV_ITEMS, SETTINGS_ITEM } from './sidebarNavItems';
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
// shouldAutoCollapse: true only when the 3-column workspace is open (a non-Home
// page + Artifacts pane + Chat pane, 2026-12-19, direct order). Changing pages
// or opening a 2-column split leaves the sidebar's state untouched.
export function Sidebar({ shouldAutoCollapse }: { shouldAutoCollapse: boolean }) {
  const [isCollapsed, setIsCollapsed] = useState(!config.sidebar.expanded);

  const turns = useSessionStore((state) => state.turns);
  const activeThreadId = useSessionStore((state) => state.activeThreadId);
  const page = usePageStore((state) => state.page);
  const setPage = usePageStore((state) => state.setPage);
  const notAvailable = useNotAvailable();
  const livePages: readonly Page[] = config.prototype.livePages;

  // Rising-edge only, not a continuous lock: entering the 3-column workspace
  // collapses the nav to make room, while still letting the user re-expand it.
  const prevShouldAutoCollapse = useRef(shouldAutoCollapse);
  useEffect(() => {
    if (shouldAutoCollapse && !prevShouldAutoCollapse.current) {
      setIsCollapsed(true);
    }
    prevShouldAutoCollapse.current = shouldAutoCollapse;
  }, [shouldAutoCollapse]);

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
      header={<SideNavHeading icon={<BrandMark isCollapsed={isCollapsed} />} heading="Merlin" headingHref="#home" as={BrandHomeLink} />}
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
          label="Home"
          icon={<HomeIcon width={16} height={16} />}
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
