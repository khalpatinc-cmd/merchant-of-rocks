import { CONFIG } from "./config";
import type { PaveTriangles } from "./regions";

export interface GemSamples {
  /** 3 floats per stone. */
  positions: Float32Array;
  /** 3 floats per stone: surface normal (stone table axis). */
  normals: Float32Array;
  /** 1 float per stone: random roll around the normal, radians. */
  rolls: Float32Array;
  /** 1 float per stone: scale multiplier. */
  scales: Float32Array;
  /** 1 float per stone: sparkle phase, 0..1. */
  phases: Float32Array;
  count: number;
}

/** Deterministic PRNG so a given stone count always produces the same setting. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, GemSamples>();

/**
 * Poisson-disk-ish rejection sampling over the pavé triangles only, accelerated
 * by a uniform spatial hash. Area-weighted triangle picking keeps the density
 * even across the body. Typically well under 150 ms for 2400 stones.
 */
export function sampleGems(pave: PaveTriangles, target: number, seed = 1337): GemSamples {
  const key = `${target}:${seed}:${pave.count}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const rand = mulberry32(seed);
  const minDist = CONFIG.pave.radius * CONFIG.pave.minDistFactor;
  const cell = minDist;
  const invCell = 1 / cell;
  const grid = new Map<number, number[]>();

  const positions = new Float32Array(target * 3);
  const normals = new Float32Array(target * 3);
  const rolls = new Float32Array(target);
  const scales = new Float32Array(target);
  const phases = new Float32Array(target);

  // Area CDF for uniform-by-area triangle picking.
  const cdf = new Float32Array(pave.count);
  let acc = 0;
  for (let i = 0; i < pave.count; i++) {
    acc += pave.areas[i] ?? 0;
    cdf[i] = acc;
  }
  const total = acc || 1;

  const pickTriangle = (r: number) => {
    let lo = 0;
    let hi = pave.count - 1;
    const v = r * total;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((cdf[mid] ?? 0) < v) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const hash = (x: number, y: number, z: number) =>
    (Math.floor(x * invCell) * 73856093) ^
    (Math.floor(y * invCell) * 19349663) ^
    (Math.floor(z * invCell) * 83492791);

  let count = 0;
  const maxTries = target * 14;
  for (let attempt = 0; attempt < maxTries && count < target; attempt++) {
    const t = pickTriangle(rand());
    const o = t * 9;
    let u = rand();
    let v = rand();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    const ax = pave.positions[o] ?? 0;
    const ay = pave.positions[o + 1] ?? 0;
    const az = pave.positions[o + 2] ?? 0;
    const bx = pave.positions[o + 3] ?? 0;
    const by = pave.positions[o + 4] ?? 0;
    const bz = pave.positions[o + 5] ?? 0;
    const cx = pave.positions[o + 6] ?? 0;
    const cy = pave.positions[o + 7] ?? 0;
    const cz = pave.positions[o + 8] ?? 0;
    const px = ax * w + bx * u + cx * v;
    const py = ay * w + by * u + cy * v;
    const pz = az * w + bz * u + cz * v;

    // Neighbourhood check across the 27 surrounding cells.
    let rejected = false;
    const gx = Math.floor(px * invCell);
    const gy = Math.floor(py * invCell);
    const gz = Math.floor(pz * invCell);
    for (let dx = -1; dx <= 1 && !rejected; dx++) {
      for (let dy = -1; dy <= 1 && !rejected; dy++) {
        for (let dz = -1; dz <= 1 && !rejected; dz++) {
          const bucket = grid.get(
            ((gx + dx) * 73856093) ^ ((gy + dy) * 19349663) ^ ((gz + dz) * 83492791),
          );
          if (!bucket) continue;
          for (const j of bucket) {
            const qx = positions[j * 3] ?? 0;
            const qy = positions[j * 3 + 1] ?? 0;
            const qz = positions[j * 3 + 2] ?? 0;
            const d2 = (qx - px) ** 2 + (qy - py) ** 2 + (qz - pz) ** 2;
            if (d2 < minDist * minDist) {
              rejected = true;
              break;
            }
          }
        }
      }
    }
    if (rejected) continue;

    const nx = pave.normals[t * 3] ?? 0;
    const ny = pave.normals[t * 3 + 1] ?? 1;
    const nz = pave.normals[t * 3 + 2] ?? 0;
    const off = CONFIG.pave.normalOffset;

    positions[count * 3] = px + nx * off;
    positions[count * 3 + 1] = py + ny * off;
    positions[count * 3 + 2] = pz + nz * off;
    normals[count * 3] = nx;
    normals[count * 3 + 1] = ny;
    normals[count * 3 + 2] = nz;
    rolls[count] = rand() * Math.PI * 2;
    scales[count] = 1 + (rand() * 2 - 1) * CONFIG.pave.scaleJitter;
    phases[count] = rand();

    const h = hash(px, py, pz);
    const bucket = grid.get(h);
    if (bucket) bucket.push(count);
    else grid.set(h, [count]);
    count++;
  }

  const result: GemSamples = {
    positions: positions.subarray(0, count * 3),
    normals: normals.subarray(0, count * 3),
    rolls: rolls.subarray(0, count),
    scales: scales.subarray(0, count),
    phases: phases.subarray(0, count),
    count,
  };
  cache.set(key, result);
  return result;
}
