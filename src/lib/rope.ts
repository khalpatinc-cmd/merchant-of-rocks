/**
 * Pure TypeScript Verlet rope. No React, no three.js — just numbers, so it can
 * be unit-tested and stepped at a fixed rate independent of the render loop.
 */

export interface RopeOptions {
  nodes: number;
  length: number;
  anchor: [number, number, number];
  gravity: number;
  damping: number;
  iterations: number;
  fixedStep: number;
  maxSubsteps: number;
  maxDelta: number;
}

export class Rope {
  readonly count: number;
  readonly segment: number;
  /** xyz per node, current positions. */
  readonly pos: Float32Array;
  private readonly prev: Float32Array;
  private readonly opts: RopeOptions;
  private accumulator = 0;
  private time = 0;
  /** When grabbed, the tail node is pinned to this point. */
  private target: [number, number, number] | null = null;
  /** Rest (hanging) position of every node — the recenter spring target. */
  private readonly rest: Float32Array;
  /** 0 = free, 1 = full recenter spring. Eased in/out, never snapped. */
  private recenter = 0;
  private recentering = false;
  wind = 0;

  constructor(opts: RopeOptions) {
    this.opts = opts;
    this.count = opts.nodes;
    this.segment = opts.length / (opts.nodes - 1);
    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.rest = new Float32Array(this.count * 3);
    const [ax, ay, az] = opts.anchor;
    for (let i = 0; i < this.count; i++) {
      this.rest[i * 3] = ax;
      this.rest[i * 3 + 1] = ay - this.segment * i;
      this.rest[i * 3 + 2] = az;
    }
    this.reset();
  }

  reset() {
    const [ax, ay, az] = this.opts.anchor;
    for (let i = 0; i < this.count; i++) {
      const y = ay - this.segment * i;
      this.pos[i * 3] = ax;
      this.pos[i * 3 + 1] = y;
      this.pos[i * 3 + 2] = az;
      this.prev[i * 3] = ax;
      this.prev[i * 3 + 1] = y;
      this.prev[i * 3 + 2] = az;
    }
    this.recenter = 0;
    this.recentering = false;
  }

  /**
   * Starts a springy return to the hanging rest pose. Implemented as a real
   * critically-underdamped spring applied inside the Verlet integrator, so the
   * chain keeps colliding with its own length constraints while it snaps home.
   */
  startRecenter() {
    this.target = null;
    this.recentering = true;
  }

  stopRecenter() {
    this.recentering = false;
  }

  get recentered() {
    return this.recentering;
  }

  /** Max distance of any node from its rest position. */
  get restError() {
    let max = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const d = Math.hypot(
        (this.pos[o] ?? 0) - (this.rest[o] ?? 0),
        (this.pos[o + 1] ?? 0) - (this.rest[o + 1] ?? 0),
        (this.pos[o + 2] ?? 0) - (this.rest[o + 2] ?? 0),
      );
      if (d > max) max = d;
    }
    return max;
  }

  get tail() {
    const i = (this.count - 1) * 3;
    return [this.pos[i] ?? 0, this.pos[i + 1] ?? 0, this.pos[i + 2] ?? 0] as [
      number,
      number,
      number,
    ];
  }

  /** Velocity of the tail node in units/second. */
  get tailVelocity(): [number, number, number] {
    const i = (this.count - 1) * 3;
    const s = 1 / this.opts.fixedStep;
    return [
      ((this.pos[i] ?? 0) - (this.prev[i] ?? 0)) * s,
      ((this.pos[i + 1] ?? 0) - (this.prev[i + 1] ?? 0)) * s,
      ((this.pos[i + 2] ?? 0) - (this.prev[i + 2] ?? 0)) * s,
    ];
  }

  /** Direction of the final segment (points from node n-2 to n-1). */
  get tailDirection(): [number, number, number] {
    const a = (this.count - 2) * 3;
    const b = (this.count - 1) * 3;
    let dx = (this.pos[b] ?? 0) - (this.pos[a] ?? 0);
    let dy = (this.pos[b + 1] ?? 0) - (this.pos[a + 1] ?? 0);
    let dz = (this.pos[b + 2] ?? 0) - (this.pos[a + 2] ?? 0);
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;
    return [dx, dy, dz];
  }

  grab(x: number, y: number, z: number) {
    this.recentering = false;
    this.target = [x, y, z];
  }

  moveGrab(x: number, y: number, z: number) {
    if (this.target) this.target = [x, y, z];
  }

  release(vx: number, vy: number, vz: number) {
    this.target = null;
    this.applyTailImpulse(vx, vy, vz);
  }

  get grabbed() {
    return this.target !== null;
  }

  /** Adds an instantaneous velocity (units/s) to the tail node. */
  applyTailImpulse(vx: number, vy: number, vz: number) {
    this.recentering = false;
    const i = (this.count - 1) * 3;
    const dt = this.opts.fixedStep;
    this.prev[i] = (this.pos[i] ?? 0) - vx * dt;
    this.prev[i + 1] = (this.pos[i + 1] ?? 0) - vy * dt;
    this.prev[i + 2] = (this.pos[i + 2] ?? 0) - vz * dt;
  }

  /** Advances the simulation with a fixed timestep accumulator. */
  update(delta: number) {
    const { fixedStep, maxSubsteps, maxDelta } = this.opts;
    this.accumulator += Math.min(Math.max(delta, 0), maxDelta);
    let steps = 0;
    while (this.accumulator >= fixedStep && steps < maxSubsteps) {
      this.step(fixedStep);
      this.accumulator -= fixedStep;
      steps++;
    }
    if (steps === maxSubsteps) this.accumulator = 0;
  }

  private step(dt: number) {
    this.time += dt;
    const { gravity, damping, iterations, anchor } = this.opts;
    const windX = Math.sin(this.time * 0.61) * this.wind + Math.sin(this.time * 0.23) * this.wind;
    const windZ = Math.cos(this.time * 0.47) * this.wind * 0.6;

    // Ease the recenter spring in and out so it never pops.
    const goal = this.recentering ? 1 : 0;
    this.recenter += (goal - this.recenter) * (1 - Math.exp(-14 * dt));
    const r = this.recenter < 0.001 ? 0 : this.recenter;
    // Underdamped spring: a little overshoot, then it settles — that's the snap.
    const k = 54 * r;
    const c = 5.6 * r;

    // Integrate
    for (let i = 1; i < this.count; i++) {
      const o = i * 3;
      const px = this.pos[o] ?? 0;
      const py = this.pos[o + 1] ?? 0;
      const pz = this.pos[o + 2] ?? 0;
      const vx = (px - (this.prev[o] ?? 0)) * damping;
      const vy = (py - (this.prev[o + 1] ?? 0)) * damping;
      const vz = (pz - (this.prev[o + 2] ?? 0)) * damping;
      this.prev[o] = px;
      this.prev[o + 1] = py;
      this.prev[o + 2] = pz;
      // Lower nodes catch more wind.
      const w = i / (this.count - 1);
      // Wind is an acceleration, so it integrates as dt² exactly like gravity.
      let ax = windX * w * dt * dt;
      let ay = gravity * dt * dt;
      let az = windZ * w * dt * dt;
      if (r > 0) {
        // Gravity is cancelled in proportion to the spring so the rest pose is exact.
        ay -= gravity * dt * dt * r;
        ax += (((this.rest[o] ?? 0) - px) * k) * dt * dt - c * vx * dt;
        ay += (((this.rest[o + 1] ?? 0) - py) * k) * dt * dt - c * vy * dt;
        az += (((this.rest[o + 2] ?? 0) - pz) * k) * dt * dt - c * vz * dt;
      }
      this.pos[o] = px + vx + ax;
      this.pos[o + 1] = py + vy + ay;
      this.pos[o + 2] = pz + vz + az;
    }

    // Constraints
    for (let it = 0; it < iterations; it++) {
      // Anchor
      this.pos[0] = anchor[0];
      this.pos[1] = anchor[1];
      this.pos[2] = anchor[2];
      if (this.target) {
        const o = (this.count - 1) * 3;
        this.pos[o] = this.target[0];
        this.pos[o + 1] = this.target[1];
        this.pos[o + 2] = this.target[2];
      }
      for (let i = 0; i < this.count - 1; i++) {
        const a = i * 3;
        const b = (i + 1) * 3;
        const dx = (this.pos[b] ?? 0) - (this.pos[a] ?? 0);
        const dy = (this.pos[b + 1] ?? 0) - (this.pos[a + 1] ?? 0);
        const dz = (this.pos[b + 2] ?? 0) - (this.pos[a + 2] ?? 0);
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        const diff = (dist - this.segment) / dist;
        const aFixed = i === 0;
        const bFixed = i + 1 === this.count - 1 && this.target !== null;
        let wa = 0.5;
        let wb = 0.5;
        if (aFixed && bFixed) continue;
        if (aFixed) {
          wa = 0;
          wb = 1;
        } else if (bFixed) {
          wa = 1;
          wb = 0;
        }
        this.pos[a] = (this.pos[a] ?? 0) + dx * diff * wa;
        this.pos[a + 1] = (this.pos[a + 1] ?? 0) + dy * diff * wa;
        this.pos[a + 2] = (this.pos[a + 2] ?? 0) + dz * diff * wa;
        this.pos[b] = (this.pos[b] ?? 0) - dx * diff * wb;
        this.pos[b + 1] = (this.pos[b + 1] ?? 0) - dy * diff * wb;
        this.pos[b + 2] = (this.pos[b + 2] ?? 0) - dz * diff * wb;
      }
    }
  }
}
