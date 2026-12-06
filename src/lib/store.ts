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
  /** The visitor's `prefers-reduced-motion` setting: no idle sway, no spin. */
  reducedMotion: boolean;
  /** D and R only work when the page was opened with `?debug`. */
  debugAllowed: boolean;
  /** WebGL: pending until the canvas starts, then ok, unavailable or lost. */
  gl: GlState;
  /** Review only: shift the bird right on narrow screens to clear a title at the top. */
  shiftBird: boolean;
  setShiftBird: (v: boolean) => void;
  setGl: (v: GlState) => void;
  setReducedMotion: (v: boolean) => void;
  setDebugAllowed: (v: boolean) => void;
  setTheme: (t: ThemeId) => void;
  toggleMuted: () => void;
  markInteracted: () => void;
  setGemCount: (n: number) => void;
  toggleDebug: () => void;
  toggleRegionDebug: () => void;
  requestReset: () => void;
}

export type GlState = "pending" | "ok" | "unavailable" | "lost";

const STORAGE_KEY = "mor:muted";

export const useToyStore = create<ToyState>((set) => ({
  theme: "pulses",
  muted: false,
  hasInteracted: false,
  gemCount: 0,
  debugMode: false,
  regionDebug: false,
  resetToken: 0,
  reducedMotion: false,
  debugAllowed: false,
  gl: "pending",
  shiftBird: false,
  setShiftBird: (shiftBird) => set({ shiftBird }),
  setGl: (gl) => set({ gl }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setDebugAllowed: (debugAllowed) => set({ debugAllowed }),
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
