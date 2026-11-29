import { Badge } from '@astryxdesign/core/Badge';

// The canonical provenance chip — identical rendering wherever a source
// system is cited (trail steps, panel attributions, recommendations),
// so users recognize a source by its chip before reading its name
// (node-vocabulary.md Trail section). Astryx's Badge, the same label
// component as "Ready" and "Live data" (2026-11-29, direct order: "should be
// label comp", not the squared-off Token).
export function SourceChip({ name }: { name: string }) {
  return <Badge label={name} variant="neutral" />;
}
