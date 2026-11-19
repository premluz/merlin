import type { ThinkingStep } from "../../contracts/thinking";
import { useDataModeStore } from "../stores/dataModeStore";
import { generateScene } from "./gatewayResolver";
import { createExactIntentResolver, createKeywordResolver } from "./keywordResolver";
import type { IntentResolver, ResolvedScene } from "./types";

// Phase 27: the one place that picks a resolver, so shell call sites never
// name an implementation (CLAUDE.md §3). Live mode generates first, except that
// an exact authored intent (an app link to a prepared scene) keeps its scene;
// demo mode, and live mode when generation can't answer, use the prepared scenes.

const FALLBACK_NOTE_MS = 400;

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
      if (useDataModeStore.getState().dataMode !== "live") return keyword.resolve(query);
      const authored = await exact.resolve(query);
      if (authored !== null) return authored;
      const outcome = await generateScene(query);
      if (outcome.kind === "scene") return outcome.resolved;
      if (outcome.kind === "unavailable") console.error(`resolver: scene generation unavailable, trying prepared scenes: ${outcome.message}`);
      const prepared = await keyword.resolve(query);
      if (prepared === null) return null;
      const label = outcome.kind === "no-answer" ? "No live panels answer this — showing a prepared scene" : "Live generation unavailable — showing a prepared scene";
      return withFallbackNote(prepared, label, outcome.message);
    },
  };
}
