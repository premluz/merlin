import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import { Icon } from '@astryxdesign/core/Icon';
import { usePageStore, type Page } from '../../engine/stores/pageStore';
import { resolveEntityDetail } from '../../engine/entityDetail';
import { NAV_ITEMS, SETTINGS_ITEM } from './sidebarNavItems';
import styles from './TopBarBreadcrumb.module.css';

// Chevron, as in the reference ("Voices › Explore"), not Astryx's default slash.
const SEPARATOR = <Icon icon="chevronRight" size="sm" color="secondary" />;

// Labels come from the nav itself, so a crumb always reads the same as the
// place you'd click to get there. Pages outside the nav name themselves.
const PAGE_LABEL: Partial<Record<Page, string>> = {
  ...Object.fromEntries([...NAV_ITEMS, SETTINGS_ITEM].map((item) => [item.page, item.label])),
  investigations: 'Investigations',
};

// Top bar breadcrumb (2026-10-25, direct order, reference: ElevenLabs
// "Voices › Explore"): smaller than a page title, the parent secondary and
// clickable, the current place primary. Entity detail sits under Discover,
// the asset browser it opens from; its name comes from the universe-wide
// entity model so every Discover entity resolves, not just the two
// TradableAsset fixtures.
export function TopBarBreadcrumb({ page, homeTitle }: { page: Page; homeTitle: string }) {
  const selectedEntityId = usePageStore((state) => state.selectedEntityId);
  const setPage = usePageStore((state) => state.setPage);

  if (page === 'entity-detail') {
    const name = selectedEntityId ? resolveEntityDetail(selectedEntityId)?.name : undefined;
    return (
      <Breadcrumbs label="Location" separator={SEPARATOR} className={styles.root}>
        <BreadcrumbItem onClick={() => setPage('entities')}>{PAGE_LABEL.entities ?? 'Discover'}</BreadcrumbItem>
        <BreadcrumbItem isCurrent>{name ?? 'Asset'}</BreadcrumbItem>
      </Breadcrumbs>
    );
  }

  return (
    <Breadcrumbs label="Location" separator={SEPARATOR} className={styles.root}>
      <BreadcrumbItem isCurrent>{page === 'home' ? homeTitle : (PAGE_LABEL[page] ?? page)}</BreadcrumbItem>
    </Breadcrumbs>
  );
}
