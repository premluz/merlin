import { EmptyState } from '@astryxdesign/core/EmptyState';

// Live mode has no AI synthesis source, so aiRationale/keyIssues are absent
// by design; the panel says so rather than silently disappearing.
export function AnalysisNotGenerated() {
  return (
    <EmptyState
      title="Analysis not generated yet"
      description="AI synthesis isn't connected in live mode."
    />
  );
}

export function NoLiveData({ what }: { what: string }) {
  return <EmptyState title={`No ${what} in live data`} description="The live source doesn't provide this yet." />;
}
