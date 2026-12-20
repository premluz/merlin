import { useMemo } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { MarketPulseItem } from './MarketPulseCard';
import { MarketPulseFeed } from './MarketPulseFeed';
import marketPulseJson from '../../../universe/marketPulse.json';
import { ready } from '../../contracts/remoteData';
import { demoFundamentals, demoHeadlines, demoMarketAssets, demoMarketSummary } from '../../engine/demoMarketPulse';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { submitQuery } from '../../engine/submitQuery';
import { createActiveResolver } from '../../engine/resolver/activeResolver';
import { LiveMarketPulseView } from './LiveMarketPulseView';

const cards = Object.values(marketPulseJson as Record<string, MarketPulseItem & { featured: boolean }>);
const NO_FAILURES: never[] = [];
// Demo data never fails, so there is nothing to retry.
const noRetry = () => undefined;

// Page (Phase 8I, content corrected same day) — the agent's own
// surfaced-but-not-yet-investigated observations, authored per-session
// (not live-generated). A card is a signal, not a capability: headline
// (what happened, past tense, specific) + stake (why it matters) —
// never an action description. What-needs-action lives in the assembled
// investigation's own recommendation node, not the card
// (node-vocabulary.md Shell section, verbatim law). `persona` is
// data-ready only — no filtering reads it yet.
// Register law (node-vocabulary.md Shell section, verbatim): Surfaced
// and Investigated never share a row style. Surfaced: headline in the UI
// face, stake in the voice face (principle 2's "agent's interpretive
// prose" register — this IS agent-authored prose with no evidence
// behind it yet, the same class text-block/recommendation already own).
// Investigated: gains a leading document icon and an "Investigated" tag
// (ArtifactCard's own visual language, Phase 8B WO-2), stake drops to
// plain UI/data-face text — the same structural shift a card would get
// once it actually has a trail. A card stays here forever once
// surfaced — "still lives in Market Pulse, it's a record of what was
// surfaced" — clicking an investigated card opens its artifact instead
// of re-asking the same question.
export function MarketPulsePage() {
  const turns = useSessionStore((state) => state.turns);
  const setOpenArtifact = useArtifactStore((state) => state.setOpenArtifact);
  const setPage = usePageStore((state) => state.setPage);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const resolver = useMemo(() => createActiveResolver(), []);

  const artifactRefByIntent = useMemo(() => {
    const map = new Map<string, string>();
    for (const turn of turns) {
      if (turn.status === 'resolved' && turn.artifactRef) map.set(turn.utterance, turn.artifactRef);
    }
    return map;
  }, [turns]);

  // Starting a new investigation (a surfaced card, no artifact yet) is the
  // same event as submitting a query from Home or LandingState — it must
  // land on Home so the user actually sees the turn appear and the trail
  // play, not just an artifact silently landing in the global stack while
  // they're still looking at this page's feed. Re-opening an
  // already-investigated card's own result doesn't need to leave Market
  // Pulse — the stack is global, it's already visible from here.
  function handleClick(card: MarketPulseItem) {
    const artifactRef = artifactRefByIntent.get(card.intent);
    if (artifactRef) {
      setOpenArtifact(artifactRef);
    } else {
      setPage('home');
      void submitQuery(card.intent, resolver);
    }
  }

  // Demo Market Pulse (2026-12-02): the live page's movers, headlines and
  // sectors from universe data, with the agent's surfaced signals between
  // them. Read once per visit, so headline times stay put while it is open.
  const demo = useMemo(() => {
    const asOf = new Date();
    const stamp = asOf.toISOString();
    return {
      assets: ready(demoMarketAssets(), stamp),
      headlines: ready(demoHeadlines(asOf), stamp),
      fundamentals: ready(demoFundamentals(), stamp),
      summary: ready(demoMarketSummary(asOf), stamp),
    };
  }, []);

  return (
    <LiveMarketPulseView
      assets={demo.assets}
      assetFailures={NO_FAILURES}
      headlines={demo.headlines}
      fundamentals={demo.fundamentals}
      summary={demo.summary}
      onRetrySummary={noRetry}
      onOpenDetail={openEntityDetail}
      onExploreQuery={(query) => {
        setPage('home');
        void submitQuery(query, resolver);
      }}
      onSeeAllMovers={() => setPage('screener')}
      onRetryAssets={noRetry}
      onRetryHeadlines={noRetry}
      onRetryFundamentals={noRetry}
      attribution={null}
      surfaced={
        cards.length === 0 ? (
          <EmptyState title="Nothing surfaced yet" description="The agent hasn't flagged anything new this session." />
        ) : (
          // Vertical feed in one date-grouped pane (2026-11-06, direct order —
          // was a 2-column card grid); see MarketPulseFeed.tsx.
          <MarketPulseFeed
            items={cards}
            isInvestigated={(card) => artifactRefByIntent.has(card.intent)}
            onSelect={handleClick}
          />
        )
      }
    />
  );
}
