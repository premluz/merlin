import { create } from "zustand";
import type { ThinkingStep } from "../../contracts/thinking";

interface TrailState {
  steps: ThinkingStep[];
  activeIndex: number;
  isComplete: boolean;
  elapsedMs: number;
  // Wall-clock start (Date.now()) of the trail now playing, so the transcript
  // can count elapsed time between step changes; null when idle.
  startedAt: number | null;
  skip: (() => void) | null;
}

interface TrailActions {
  start: (steps: ThinkingStep[], skip: () => void, startedAt: number) => void;
  setActiveIndex: (index: number, elapsedMs: number) => void;
  finish: (elapsedMs: number) => void;
  clear: () => void;
}

const idle: TrailState = { steps: [], activeIndex: -1, isComplete: false, elapsedMs: 0, startedAt: null, skip: null };

export const useTrailStore = create<TrailState & TrailActions>((set) => ({
  ...idle,
  start: (steps, skip, startedAt) => set({ steps, activeIndex: -1, isComplete: false, elapsedMs: 0, startedAt, skip }),
  setActiveIndex: (activeIndex, elapsedMs) => set({ activeIndex, elapsedMs }),
  finish: (elapsedMs) => set({ isComplete: true, elapsedMs, skip: null }),
  clear: () => set({ ...idle }),
}));
