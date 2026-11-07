import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Badge } from '@astryxdesign/core/Badge';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { DocumentIcon } from './DocumentIcon';
import controlStyles from './PaneControlButton.module.css';

// Home top-bar control (Phase 8H, revised) — always present (disabled
// rather than hidden when there are no artifacts yet, so the control's
// position is stable and its disabled state itself communicates "nothing
// to open"). Icon is the same document glyph ArtifactCard uses for an
// artifact (DocumentIcon — a real icon-set gap, see its own comment; the
// prior `viewColumns` stand-in read as columns/grid, not a document,
// reported live). Labelled since 2026-10-25 (direct order, reference:
// ElevenLabs' top-bar buttons), so the count sits inside the button after
// the label instead of as a badge over an icon's corner.
export function ArtifactStackControl() {
  const count = useArtifactStore((state) => Object.keys(state.artifacts).length);
  const isStackOpen = useArtifactStore((state) => state.isStackOpen);
  const toggleStack = useArtifactStore((state) => state.toggleStack);

  return (
    <Button
      label="Artifacts"
      size="sm"
      icon={<Icon icon={DocumentIcon} size="sm" />}
      variant="ghost"
      className={controlStyles.control}
      aria-pressed={isStackOpen}
      isDisabled={count === 0}
      onClick={toggleStack}
      {...(count > 0 ? { endContent: <Badge variant="neutral" label={String(count)} /> } : {})}
    />
  );
}
