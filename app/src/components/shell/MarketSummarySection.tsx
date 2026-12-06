import type { CommentaryProps } from '../../contracts/props/commentary';
import type { MarketSummary } from '../../contracts/marketSummary';
import type { RemoteData } from '../../contracts/remoteData';
import type { ThinkingStepSource } from '../../contracts/thinking';
import { AiMark } from '../nodes/AiMark';
import { Commentary } from '../nodes/Commentary';
import { AsyncState } from './AsyncState';
import { PageSection } from './PageSection';

const SAMPLE: MarketSummary = {
  sentimentLine: 'Placeholder sentence for the loading state.',
  topics: [
    { headline: 'Placeholder market topic for the loading state', body: 'Placeholder paragraph text for the loading state, long enough to fill two lines of the pane.', sources: [] },
    { headline: 'Another placeholder market topic', body: 'Placeholder.', sources: [] },
    { headline: 'A third placeholder market topic', body: 'Placeholder.', sources: [] },
  ],
  asOf: '2026-01-01T00:00:00.000Z',
};

const AGENT = 'Market briefer';

/** Every source the summary cites, once each, in first-cited order. */
function citedSources(summary: MarketSummary): ThinkingStepSource[] {
  const byRef = new Map<string, ThinkingStepSource>();
  for (const source of summary.topics.flatMap((topic) => topic.sources)) if (!byRef.has(source.ref)) byRef.set(source.ref, source);
  return [...byRef.values()];
}

/** What every place showing this summary's text carries: its writer (named to assistive tech), when, and its sources as the source stack (2026-12-05). */
function provenance(summary: MarketSummary): Pick<CommentaryProps, 'agent' | 'updatedAt' | 'sources'> {
  const sources = citedSources(summary);
  return { agent: AGENT, updatedAt: summary.asOf, ...(sources.length === 0 ? {} : { sources }) };
}

/** The sentiment dial's one-line note: written once the summary is, a skeleton while it is being written, nothing otherwise. */
export function sentimentCommentary(summary: RemoteData<MarketSummary>): CommentaryProps | undefined {
  if (summary.status === 'loading') return { agent: AGENT, variant: 'inline', status: 'generating' };
  if (summary.status !== 'ready') return undefined;
  return { ...provenance(summary.data), variant: 'inline', text: summary.data.sentimentLine };
}

interface MarketSummarySectionProps {
  summary: RemoteData<MarketSummary>;
  onRetry: () => void;
}

// Market Pulse (2026-12-03, direct order, reference: an expandable "Market
// Summary" list): the day in a few topics, each a headline that opens to a
// short paragraph, the first open. Phase 37: the whole section is AI-written,
// so the mark sits beside its title and the body is a summary commentary.
export function MarketSummarySection({ summary, onRetry }: MarketSummarySectionProps) {
  return (
    <PageSection title={<><AiMark />Market summary</>}>
      <AsyncState remote={summary} sample={SAMPLE} onRetry={onRetry} emptyTitle="No market summary">
        {(data) => (
          <Commentary
            {...provenance(data)}
            variant="summary"
            points={data.topics.map((topic) => ({ headline: topic.headline, body: topic.body }))}
          />
        )}
      </AsyncState>
    </PageSection>
  );
}
