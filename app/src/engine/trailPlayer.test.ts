import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ThinkingStep } from "../contracts/thinking";
import { config } from "../config";
import { useTrailStore } from "./stores/trailStore";
import { playTrail } from "./trailPlayer";

const HOLD = config.trail.recordedStepMs;
const step = (id: string, durationMs: number): ThinkingStep => ({ id, kind: "plan", label: id, durationMs });
const steps = [step("plan", 4000), step("retrieve", 2500), step("verify", 1)];
const RECORDED_TOTAL = 4000 + 2500 + 1;

describe("playTrail", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("plays an authored trail for each step's full duration", () => {
    const done = vi.fn();
    playTrail(steps, done);
    vi.advanceTimersByTime(RECORDED_TOTAL - 1);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledOnce();
  });

  it("holds a recorded trail's steps briefly but reports the real elapsed time", () => {
    const done = vi.fn();
    playTrail(steps, done, "recorded");
    vi.advanceTimersByTime(HOLD + HOLD + 1);
    expect(done).toHaveBeenCalledOnce();
    expect(useTrailStore.getState().elapsedMs).toBe(RECORDED_TOTAL);
    expect(useTrailStore.getState().steps.map((s) => s.durationMs)).toEqual([4000, 2500, 1]);
  });
});
