import { useMemo, type MouseEvent } from 'react';
import { buildAlertRows } from '../../engine/alerts';
import { resolveClickedEntityId } from '../../engine/entityLinkClick';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { PageShell } from './PageShell';
import { PageSection } from './PageSection';
import { SignalFeed } from '../nodes/SignalFeed';

// Alerts (2026-10-25, nav consolidation order): a persistent list of
// everything that has triggered a notification — the venue's standing alerts
// (universe/alerts.json) plus every alert pushed into this session — in the
// same row craft as the signal-feed node (SignalFeed, reused directly, as the
// static dashboards reuse registry nodes). The bell's badge counts the
// unseen ones and links here. An entity in a row browses to its detail page
// (browse first, investigate second), via the same delegated data-attribute
// listener the dashboards use. Informational only: a row never executes.
export function AlertsPage() {
  const turns = useSessionStore((state) => state.turns);
  const artifacts = useArtifactStore((state) => state.artifacts);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const data = useMemo(() => buildAlertRows(turns, artifacts), [turns, artifacts]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const entityId = resolveClickedEntityId(event);
    if (entityId) openEntityDetail(entityId);
  };

  return (
    <PageShell title="Alerts" scrollRestoreKey="alerts">
      <PageSection title="All alerts" source={`${data.rows.length} total`}>
        <div onClick={handleClick}>
          <SignalFeed data={data} />
        </div>
      </PageSection>
    </PageShell>
  );
}
