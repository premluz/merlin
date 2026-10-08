import { create } from "zustand";

export type ApprovalMode = "ask" | "skip";

interface ApprovalModeState {
  mode: ApprovalMode;
  setMode: (mode: ApprovalMode) => void;
}

// Composer footer's approval-mode choice (2026-10-04, direct order).
// Shared across the landing composer and the docked chat composer so the
// choice survives the landing → transcript transition. Session-scoped,
// never persisted — same posture as walletConnectionStore. It records the
// user's preference only; the trail player does not yet pause on it.
export const useApprovalModeStore = create<ApprovalModeState>((set) => ({
  mode: "ask",
  setMode: (mode) => set({ mode }),
}));
