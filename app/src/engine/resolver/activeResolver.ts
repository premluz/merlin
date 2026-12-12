import type { ThinkingStep } from "../../contracts/thinking";
import { withOwnContext } from "../portfolio/ownContext";
import { resolveDemoAnswer } from "../demoAnswers/demoAnswers";
import { loadOwnPortfolio, resolveOwnPortfolio, resolveOwnQuestion } from "../portfolio/ownPortfolioResolver";
import { isAboutOwnHoldings } from "../portfolio/ownQuestion";
import { useDataModeStore } from "../stores/dataModeStore";
import { useImportedHoldingsStore } from "../stores/importedHoldingsStore";
import { useSynthesisSettingsStore } from "../stores/synthesisSettingsStore";
import { generateScene } from "./gatewayResolver";
import { createExactIntentResolver, createKeywordResolver } from "./keywordResolver";
import type { IntentResolver, ResolvedScene } from "./types";

// Phase 27: the one place that picks a resolver, so shell call sites never
// name an implementation (CLAUDE.md §3). Live mode generates first, except that
// an exact authored intent (an app link to a prepared scene) keeps its scene;
// demo mode, and live mode when generation can't answer, use the prepared scenes.
// Phase 32: in live mode a portfolio question with holdings imported is answered locally.
// Phase 42: a generated answer is then read against those holdings, in the browser.
// Phase 40: so is a what-if about those holdings (a sale, a price move, the way back under the limits).
// Phase 43: and a question about their risk or what moved them today. Demo mode works out the same
// answers from the sample portfolio, plus the market and comparison answers, before its prepared scenes.

const FALLBACK_NOTE_MS = 400;
// The prepared scene that marks a question as being about the user's portfolio.
const PORTFOLIO_SCENE_ID = "portfolio-review";
const WITHHELD_LABEL = "Not sent to a model: this question is about your holdings";
const WITHHELD_DETAIL = "Showing your portfolio instead. To allow it, switch on “Send questions about my holdings to the model” in Settings → AI synthesis.";

// Prem's ruling, 2026-12-11: a question about the user's own holdings reaches a model only with the Settings switch on.
function mustWithhold(query: string): boolean {
  if (useSynthesisSettingsStore.getState().sendOwnQuestions) return false;
  const positions = useImportedHoldingsStore.getState().accounts.flatMap((account) => account.positions);
  return isAboutOwnHoldings(query, positions);
}

// The trail says plainly that this answer is a prepared scene, never passing it off as generated.
function withFallbackNote(resolved: ResolvedScene, label: string, detail: string): ResolvedScene {
  const note: ThinkingStep = { id: "fallback-note", kind: "verify", label, detail, durationMs: FALLBACK_NOTE_MS };
  return { ...resolved, scene: { ...resolved.scene, thinking: [note, ...resolved.scene.thinking] } };
}

export function createActiveResolver(): IntentResolver {
  const keyword = createKeywordResolver();
  const exact = createExactIntentResolver();
  return {
    async resolve(query) {
      // An app link to a prepared scene keeps its scene; otherwise a worked-out demo answer comes before fuzzy matching.
      if (useDataModeStore.getState().dataMode !== "live") return (await exact.resolve(query)) ?? resolveDemoAnswer(query) ?? keyword.resolve(query);
      // A what-if, risk or what-moved-it question about the holdings is worked out here, before
      // any matching or generation, so the question never leaves the browser.
      const ownAnswer = await resolveOwnQuestion(query);
      if (ownAnswer !== null) return ownAnswer;
      // Matched once: it both spots a portfolio question and is the fallback below.
      const prepared = await keyword.resolve(query);
      // A portfolio question is answered from the user's own imported holdings,
      // in this browser, before anything is sent to be generated.
      if (prepared?.scene.id === PORTFOLIO_SCENE_ID) {
        const own = await resolveOwnPortfolio();
        if (own !== null) return own;
      }
      const authored = await exact.resolve(query);
      if (authored !== null) return authored;
      if (mustWithhold(query)) {
        const own = (await resolveOwnPortfolio()) ?? prepared;
        return own === null ? null : withFallbackNote(own, WITHHELD_LABEL, WITHHELD_DETAIL);
      }
      // The holdings are valued alongside generation, from public lists only,
      // so a generated answer can be read against them once it arrives.
      const [outcome, own] = await Promise.all([generateScene(query), loadOwnPortfolio()]);
      if (outcome.kind === "scene") return own === null ? outcome.resolved : withOwnContext(outcome.resolved, own);
      if (outcome.kind === "unavailable") console.error(`resolver: scene generation unavailable, trying prepared scenes: ${outcome.message}`);
      if (prepared === null) return null;
      const label = outcome.kind === "no-answer" ? "No live panels answer this — showing a prepared scene" : "Live generation unavailable — showing a prepared scene";
      return withFallbackNote(prepared, label, outcome.message);
    },
  };
}
