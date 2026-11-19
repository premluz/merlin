import { EmptyState } from '@astryxdesign/core/EmptyState';

// Live AI synthesis replaced the "Analysis not generated yet" placeholder in
// Phase 26 (LiveSynthesisPanels); this file keeps the no-live-source state.
export function NoLiveData({ what }: { what: string }) {
  return <EmptyState title={`No ${what} in live data`} description="The live source doesn't provide this yet." />;
}
