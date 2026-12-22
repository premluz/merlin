import { useMemo, type MouseEvent } from 'react';
import type { HydratedScene } from '../../contracts/scene';
import { resolveClickedEntityId } from '../../engine/entityLinkClick';
import { resolveClickedViewTarget } from '../../engine/viewTargetClick';
import { withPageReveals } from '../../engine/portfolio/pageReveals';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import styles from './PortfolioSceneMount.module.css';

export interface PortfolioSceneMountProps {
  scene: HydratedScene;
  /** First stagger step for the scene's panels (1 when a hero section precedes it). */
  revealOffset?: number;
  /** Omitted where assets have no detail page to open (demo mode). */
  onOpenDetail?: (id: string) => void;
  /** Receives the `data-view-target` of a clicked scene control (e.g. a node's link to another view). */
  onViewTarget?: (target: string) => void;
}

// Mount point for a generated portfolio scene. Entity cells carry
// data-entity-id; this delegated listener is their only route out (rule 7).
export function PortfolioSceneMount({ scene, revealOffset = 0, onOpenDetail, onViewTarget }: PortfolioSceneMountProps) {
  const pageScene = useMemo(() => withPageReveals(scene, revealOffset), [scene, revealOffset]);
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const entityId = resolveClickedEntityId(event);
    if (entityId && onOpenDetail !== undefined) onOpenDetail(entityId);
    const viewTarget = resolveClickedViewTarget(event);
    if (viewTarget !== null && onViewTarget !== undefined) onViewTarget(viewTarget);
  };
  return (
    <div className={styles.mount} onClick={handleClick}>
      <SceneRenderer scene={pageScene} />
    </div>
  );
}
