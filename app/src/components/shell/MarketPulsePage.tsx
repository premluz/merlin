import { useMemo } from 'react';
import { Grid } from '@astryxdesign/core/Grid';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { MarketPulseCard, type MarketPulseItem } from './MarketPulseCard';
import marketPulseJson from '../../../universe/marketPulse.json';
import { useSessionStore } from '../../engine/stores/sessionStore';
import { useArtifactStore } from '../../engine/stores/artifactStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { submitQuery } from '../../engine/submitQuery';
import { createKeywordResolver } from '../../engine/resolver/keywordResolver';
import { PageShell } from './PageShell';

const cards = Object.values(marketPulseJson as Record<string, MarketPulseItem & { featured: boolean }>);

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
  const resolver = useMemo(() => createKeywordResolver(), []);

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
  // they're still looking at this page's card grid. Re-opening an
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

  return (
    <PageShell title="Market Pulse">
      {cards.length === 0 ? (
        <EmptyState title="Nothing surfaced yet" description="The agent hasn't flagged anything new this session." />
      ) : (
        // gap={4} (16px): ratified page-section/card-grid gap
        // (node-vocabulary.md Shell section, 2026-08-10) — found via
        // merlin-layout-law's sweep (2026-08-13); was gap={3}/12px,
        // never compared against Discover's sibling card grid.
        // Two columns at most (2026-10-25, reference: ElevenLabs' template
        // grid) — headlines are full sentences and read better wider.
        <Grid columns={{ minWidth: 280, max: 2 }} gap={4}>
          {cards.map((card) => (
            <MarketPulseCard
              key={card.id}
              item={card}
              isInvestigated={artifactRefByIntent.has(card.intent)}
              onSelect={() => handleClick(card)}
            />
          ))}
        </Grid>
      )}
    </PageShell>
  );
}
