import { create } from "zustand";

interface DevStats {
  fps: number;
  calls: number;
  triangles: number;
  dpr: number;
  quality: number;
  set: (s: Partial<Omit<DevStats, "set">>) => void;
}

export const useDevStats = create<DevStats>((set) => ({
  fps: 0,
  calls: 0,
  triangles: 0,
  dpr: 1,
  quality: 1,
  set: (s) => set(s),
}));
