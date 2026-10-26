import { create } from "zustand";

interface CommandMenuState {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

// Search & create menu (⌘K), 2026-10-25. Shared so the keyboard shortcut and
// the sidebar's Search row open the same palette. UI state only, session-
// scoped — same posture as approvalModeStore.
export const useCommandMenuStore = create<CommandMenuState>((set) => ({
  isOpen: false,
  setOpen: (isOpen) => set({ isOpen }),
}));
