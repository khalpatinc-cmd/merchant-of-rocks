import { create } from "zustand";
import type { ThemeId } from "./themes";

interface ToyState {
  theme: ThemeId;
  muted: boolean;
  hasInteracted: boolean;
  gemCount: number;
  debugMode: boolean;
  regionDebug: boolean;
  /** Increments on every RESET press; the scene springs home when it changes. */
  resetToken: number;
  setTheme: (t: ThemeId) => void;
  toggleMuted: () => void;
  markInteracted: () => void;
  setGemCount: (n: number) => void;
  toggleDebug: () => void;
  toggleRegionDebug: () => void;
  requestReset: () => void;
}

const STORAGE_KEY = "mor:muted";

export const useToyStore = create<ToyState>((set) => ({
  theme: "pulses",
  muted: false,
  hasInteracted: false,
  gemCount: 0,
  debugMode: false,
  regionDebug: false,
  resetToken: 0,
  setTheme: (theme) => set({ theme }),
  toggleMuted: () =>
    set((s) => {
      const muted = !s.muted;
      try {
        localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
      } catch {
        /* storage unavailable */
      }
      return { muted };
    }),
  markInteracted: () => set({ hasInteracted: true }),
  setGemCount: (gemCount) => set({ gemCount }),
  toggleDebug: () => set((s) => ({ debugMode: !s.debugMode })),
  toggleRegionDebug: () => set((s) => ({ regionDebug: !s.regionDebug })),
  requestReset: () => set((s) => ({ resetToken: s.resetToken + 1 })),
}));

/** Read persisted mute flag — call from an effect, never during render. */
export function hydrateMuted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) useToyStore.setState({ muted: raw === "1" });
  } catch {
    /* storage unavailable */
  }
}
