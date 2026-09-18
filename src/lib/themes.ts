export type ThemeId = "pulses" | "terminal" | "bumblebee" | "bubblegum";

export interface Theme {
  id: ThemeId;
  label: string;
  /** Pavé stone colour. */
  gem: string;
  /** Base metal for pavé setting / body. */
  metal: string;
  /** Chain + bail metal. */
  chain: string;
  /** Eye stone. */
  eye: string;
  /** Accent hardware (beak, feet, plate). */
  accent: string;
  /** Deeper accent used for shading + UI. */
  accentDeep: string;
  /** Page background (radial studio sweep). */
  bg: [string, string];
  /** Rim lightformer tint. */
  rim: string;
  /** UI radius in px. */
  radius: number;
  /** UI font stack. */
  font: string;
  /** UI foreground. */
  fg: string;
  /** UI surface. */
  surface: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  pulses: {
    id: "pulses",
    label: "Pulses",
    gem: "#FFFFFF",
    metal: "#D9D6D0",
    chain: "#F5C45A",
    eye: "#4FD86A",
    accent: "#C6FE1E",
    accentDeep: "#7FA80C",
    bg: ["#171A15", "#08090A"],
    rim: "#C6FE1E",
    radius: 8,
    font: "'Hanken Grotesk', 'Inter', sans-serif",
    fg: "#F3F6EE",
    surface: "rgba(255,255,255,0.06)",
  },
  terminal: {
    id: "terminal",
    label: "Terminal",
    gem: "#2446D6",
    metal: "#E6E2DA",
    chain: "#E6E2DA",
    eye: "#F4F8FF",
    accent: "#8FA7FF",
    accentDeep: "#2446D6",
    bg: ["#0B1020", "#05060B"],
    rim: "#2446D6",
    radius: 0,
    font: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    fg: "#DCE3FF",
    surface: "rgba(220,227,255,0.07)",
  },
  bumblebee: {
    id: "bumblebee",
    label: "Bumblebee",
    gem: "#FFD23F",
    metal: "#F5C45A",
    chain: "#F5C45A",
    eye: "#0B0B0D",
    accent: "#FFB020",
    accentDeep: "#B4700A",
    bg: ["#241A05", "#0B0803"],
    rim: "#FFB020",
    radius: 16,
    font: "'Hanken Grotesk', 'Inter', sans-serif",
    fg: "#FFF3D6",
    surface: "rgba(255,210,63,0.09)",
  },
  bubblegum: {
    id: "bubblegum",
    label: "Bubblegum",
    gem: "#FF5FA8",
    metal: "#EDB59E",
    chain: "#EDB59E",
    eye: "#FFFFFF",
    accent: "#FF4FD8",
    accentDeep: "#B41F8E",
    bg: ["#2A0F22", "#0C050A"],
    rim: "#FF4FD8",
    radius: 9999,
    font: "'Inter', 'Hanken Grotesk', sans-serif",
    fg: "#FFE7F5",
    surface: "rgba(255,95,168,0.10)",
  },
};

export const THEME_ORDER: ThemeId[] = ["pulses", "terminal", "bumblebee", "bubblegum"];
