import * as THREE from "three";
import { CONFIG } from "./config";
import { THEMES, type Theme, type ThemeId } from "./themes";

export interface ThemeRuntime {
  gem: THREE.Color;
  metal: THREE.Color;
  chain: THREE.Color;
  eye: THREE.Color;
  accent: THREE.Color;
  rim: THREE.Color;
  /** Specular multiplier: spikes mid-transition for a switch "flash". */
  flash: number;
  /** 0..1 tween progress. */
  progress: number;
}

const make = (t: Theme): ThemeRuntime => ({
  gem: new THREE.Color(t.gem),
  metal: new THREE.Color(t.metal),
  chain: new THREE.Color(t.chain),
  eye: new THREE.Color(t.eye),
  accent: new THREE.Color(t.accent),
  rim: new THREE.Color(t.rim),
  flash: 1,
  progress: 1,
});

export const themeRuntime: ThemeRuntime = make(THEMES.pulses);

const from = make(THEMES.pulses);
let target: Theme = THEMES.pulses;
let elapsed: number = CONFIG.theme.transitionMs;

export function getThemeTarget(): Theme {
  return target;
}

export function setThemeTarget(id: ThemeId) {
  const next = THEMES[id];
  if (next.id === target.id) return;
  // Snapshot the *current* blend so mid-tween switches stay continuous.
  from.gem.copy(themeRuntime.gem);
  from.metal.copy(themeRuntime.metal);
  from.chain.copy(themeRuntime.chain);
  from.eye.copy(themeRuntime.eye);
  from.accent.copy(themeRuntime.accent);
  from.rim.copy(themeRuntime.rim);
  target = next;
  elapsed = 0;
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const tmp = new THREE.Color();

export function updateThemeTween(deltaMs: number) {
  const dur = CONFIG.theme.transitionMs;
  if (elapsed >= dur) {
    themeRuntime.flash = 1;
    themeRuntime.progress = 1;
    return;
  }
  elapsed = Math.min(dur, elapsed + deltaMs);
  const raw = elapsed / dur;
  const t = easeInOutCubic(raw);
  themeRuntime.progress = raw;

  themeRuntime.gem.copy(from.gem).lerp(tmp.set(target.gem), t);
  themeRuntime.metal.copy(from.metal).lerp(tmp.set(target.metal), t);
  themeRuntime.chain.copy(from.chain).lerp(tmp.set(target.chain), t);
  themeRuntime.eye.copy(from.eye).lerp(tmp.set(target.eye), t);
  themeRuntime.accent.copy(from.accent).lerp(tmp.set(target.accent), t);
  themeRuntime.rim.copy(from.rim).lerp(tmp.set(target.rim), t);

  // Gaussian flash centred on flashAt.
  const d = raw - CONFIG.theme.flashAt;
  themeRuntime.flash = 1 + (CONFIG.theme.flashGain - 1) * Math.exp(-(d * d) / (2 * 0.1 * 0.1));
}
