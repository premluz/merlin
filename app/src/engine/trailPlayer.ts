import { useTrailStore } from "./stores/trailStore";
import type { ThinkingStep } from "../contracts/thinking";
import { config } from "../config";

// Monotonic generation counter: a new playTrail() call always
// supersedes whatever's in flight, so a stale player's pending setTimeout
// can never overwrite the store (or fire the wrong onComplete) after a
// second query arrives before the first trail finished.
let generation = 0;

// "authored": durationMs is the pacing a scene author chose, played as-is.
// "recorded": durationMs is how long the step really took, time the visitor
// has already spent waiting, so each step is held at most
// config.trail.recordedStepMs. The durations stay untouched for display, and
// startedAt is backdated by the time skipped so the elapsed figure still
// lands on the real total.
export type TrailPacing = "authored" | "recorded";

function holdMs(step: ThinkingStep, pacing: TrailPacing): number {
  return pacing === "recorded" ? Math.min(step.durationMs, config.trail.recordedStepMs) : step.durationMs;
}

export function playTrail(steps: ThinkingStep[], onComplete: () => void, pacing: TrailPacing = "authored"): void {
  const myGeneration = ++generation;
  const skippedMs = steps.reduce((sum, step) => sum + step.durationMs - holdMs(step, pacing), 0);
  const startedAt = Date.now() - skippedMs;
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  const isCurrent = () => myGeneration === generation;

  function finishNow() {
    if (!isCurrent()) return;
    if (timeoutHandle) clearTimeout(timeoutHandle);
    useTrailStore.getState().finish(Date.now() - startedAt);
    onComplete();
  }

  function playStep(index: number) {
    if (!isCurrent()) return;
    const step = steps[index];
    if (!step) {
      finishNow();
      return;
    }
    useTrailStore.getState().setActiveIndex(index, Date.now() - startedAt);
    timeoutHandle = setTimeout(() => playStep(index + 1), holdMs(step, pacing));
  }

  useTrailStore.getState().start(steps, finishNow, startedAt);

  if (steps.length === 0) {
    finishNow();
    return;
  }

  playStep(0);
}
