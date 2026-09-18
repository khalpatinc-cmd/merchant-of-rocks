import { CONFIG } from "./config";

/**
 * Synthesised gemstone "clink": three inharmonic partials (1 : 2.76 : 5.40 —
 * a struck-metal ratio), 2 ms attack, short exponential decay, random stereo
 * pan. No samples, no network.
 */
class ClinkEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private stamps: number[] = [];

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = CONFIG.audio.gain;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** Call from a user gesture so autoplay policy unlocks the context. */
  unlock() {
    this.ensure();
  }

  play(strength = 1) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;

    const now = ctx.currentTime;
    // Rate limit.
    this.stamps = this.stamps.filter((t) => now - t < 1);
    if (this.stamps.length >= CONFIG.audio.maxPerSecond) return;
    this.stamps.push(now);

    const s = Math.max(0.15, Math.min(1, strength));
    const [fLo, fHi] = CONFIG.audio.baseFreq;
    const base = fLo + Math.random() * (fHi - fLo);
    const [dLo, dHi] = CONFIG.audio.decay;

    const pan = ctx.createStereoPanner();
    pan.pan.value = (Math.random() * 2 - 1) * 0.6;
    pan.connect(this.master);

    CONFIG.audio.partials.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = base * ratio * (1 + (Math.random() - 0.5) * 0.02);
      const gain = ctx.createGain();
      const peak = (s * 0.9) / (i + 1.35);
      const decay = dLo + Math.random() * (dHi - dLo) * (1 - i * 0.25);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + CONFIG.audio.attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + CONFIG.audio.attack + decay);
      osc.connect(gain).connect(pan);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    });
  }
}

export const clink = new ClinkEngine();
