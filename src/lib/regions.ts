import * as THREE from "three";
import { CONFIG } from "./config";

/** Material slot order used by the classified geometry's groups. */
export const REGION_PAVE = 0;
export const REGION_ACCENT = 1;
export const REGION_EYE = 2;
export type RegionId = 0 | 1 | 2;

export interface PaveTriangles {
  /** 9 floats per triangle: p0, p1, p2 */
  positions: Float32Array;
  /** 3 floats per triangle: face normal */
  normals: Float32Array;
  /** 1 float per triangle: area */
  areas: Float32Array;
  count: number;
  totalArea: number;
}

export interface ClassifiedModel {
  geometry: THREE.BufferGeometry;
  /** Per-triangle region ids, in the *sorted* triangle order. */
  regions: Uint8Array;
  pave: PaveTriangles;
  /** Greyscale version of the baseColor map, used to re-tint the pavé base. */
  luminanceMap: THREE.Texture;
  /** Flat region colours for the dev debug view (key R). */
  debugGeometry: THREE.BufferGeometry;
  counts: { pave: number; accent: number; eye: number };
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max <= 0 ? 0 : d / max, max];
}

function classifySample(r: number, g: number, b: number): RegionId {
  const C = CONFIG.regions;
  const [h, s, v] = rgbToHsv(r / 255, g / 255, b / 255);

  if (s >= C.eyeSatMin && h >= C.eyeHue[0] && h <= C.eyeHue[1]) return REGION_EYE;
  if (s >= C.accentSatMin && v >= C.accentValMin && h >= C.accentHue[0] && h <= C.accentHue[1])
    return REGION_ACCENT;
  if (s <= C.paveSatMax && v >= C.paveValMin) return REGION_PAVE;
  // Dark, desaturated leftovers read as metal rather than stone.
  return s > C.accentSatMin ? REGION_ACCENT : REGION_PAVE;
}

/**
 * Reads the GLB baseColor texture through an offscreen canvas and classifies
 * every triangle into pavé / accent / eye, then rebuilds the index sorted by
 * region so a single draw can use a three-slot material array.
 */
export function classifyRegions(
  source: THREE.BufferGeometry,
  baseColor: THREE.Texture,
): ClassifiedModel {
  const size = CONFIG.regions.sampleSize;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.drawImage(baseColor.image as CanvasImageSource, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  const geometry = source.index ? source.toNonIndexed() : source.clone();
  geometry.computeVertexNormals();
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const uv = geometry.getAttribute("uv") as THREE.BufferAttribute;
  const triCount = Math.floor(pos.count / 3);

  const sampleRegion = (u: number, v: number): RegionId => {
    const x = Math.min(size - 1, Math.max(0, Math.round(u * (size - 1))));
    const y = Math.min(size - 1, Math.max(0, Math.round(v * (size - 1))));
    const i = (y * size + x) * 4;
    return classifySample(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
  };

  const regions = new Uint8Array(triCount);
  const votes = new Int32Array(3);

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    votes.fill(0);
    let cu = 0;
    let cv = 0;
    for (let k = 0; k < 3; k++) {
      const u = uv.getX(i0 + k);
      const v = uv.getY(i0 + k);
      cu += u / 3;
      cv += v / 3;
      const rv = sampleRegion(u, v);
      votes[rv] = (votes[rv] ?? 0) + 1;
    }
    // Centroid counts double: it is the most representative sample.
    const rc = sampleRegion(cu, cv);
    votes[rc] = (votes[rc] ?? 0) + 2;
    let best = 0;
    if ((votes[1] ?? 0) > (votes[best] ?? 0)) best = 1;
    if ((votes[2] ?? 0) > (votes[best] ?? 0)) best = 2;
    regions[t] = best;
  }

  smoothRegions(geometry, regions, triCount);

  // --- rebuild index sorted by region -------------------------------------
  const paveIds: number[] = [];
  const accentIds: number[] = [];
  const eyeIds: number[] = [];
  const buckets = [paveIds, accentIds, eyeIds];
  for (let t = 0; t < triCount; t++) {
    const r = regions[t] ?? 0;
    (buckets[r] ?? paveIds).push(t);
  }

  const sortedRegions = new Uint8Array(triCount);
  const index = new Uint32Array(triCount * 3);
  let cursor = 0;
  for (let region = 0; region < 3; region++) {
    const list = buckets[region] ?? [];
    const start = cursor * 3;
    for (const t of list) {
      sortedRegions[cursor] = region;
      index[cursor * 3] = t * 3;
      index[cursor * 3 + 1] = t * 3 + 1;
      index[cursor * 3 + 2] = t * 3 + 2;
      cursor++;
    }
    const count = cursor * 3 - start;
    if (count > 0) geometry.addGroup(start, count, region);
  }
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();

  // --- pavé triangle soup for stone sampling ------------------------------
  const pave: PaveTriangles = {
    positions: new Float32Array(paveIds.length * 9),
    normals: new Float32Array(paveIds.length * 3),
    areas: new Float32Array(paveIds.length),
    count: paveIds.length,
    totalArea: 0,
  };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < paveIds.length; i++) {
    const t = paveIds[i] ?? 0;
    a.fromBufferAttribute(pos, t * 3);
    b.fromBufferAttribute(pos, t * 3 + 1);
    c.fromBufferAttribute(pos, t * 3 + 2);
    a.toArray(pave.positions, i * 9);
    b.toArray(pave.positions, i * 9 + 3);
    c.toArray(pave.positions, i * 9 + 6);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    n.crossVectors(ab, ac);
    const area = n.length() * 0.5;
    n.normalize().toArray(pave.normals, i * 3);
    pave.areas[i] = area;
    pave.totalArea += area;
  }

  // --- luminance map for re-tinting the pavé base -------------------------
  const lum = document.createElement("canvas");
  lum.width = size;
  lum.height = size;
  const lctx = lum.getContext("2d")!;
  const img = lctx.createImageData(size, size);
  for (let i = 0; i < data.length; i += 4) {
    const y =
      0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0);
    // Compress toward mid grey so the tint, not the photo, drives the colour.
    const v = Math.max(0, Math.min(255, 128 + (y - 128) * 0.55));
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  lctx.putImageData(img, 0, 0);
  const luminanceMap = new THREE.CanvasTexture(lum);
  luminanceMap.flipY = false;
  luminanceMap.colorSpace = THREE.SRGBColorSpace;
  luminanceMap.needsUpdate = true;

  // --- debug geometry (flat region colours) -------------------------------
  const debugGeometry = geometry.clone();
  const colors = new Float32Array(pos.count * 3);
  const palette = [0.15, 0.62, 1.0, 1.0, 0.62, 0.1, 0.2, 1.0, 0.45];
  for (let t = 0; t < triCount; t++) {
    const o = (regions[t] ?? 0) * 3;
    for (let k = 0; k < 3; k++) {
      const v = (t * 3 + k) * 3;
      colors[v] = palette[o] ?? 1;
      colors[v + 1] = palette[o + 1] ?? 1;
      colors[v + 2] = palette[o + 2] ?? 1;
    }
  }
  debugGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  debugGeometry.clearGroups();

  canvas.width = canvas.height = 0;

  return {
    geometry,
    regions: sortedRegions,
    pave,
    luminanceMap,
    debugGeometry,
    counts: { pave: paveIds.length, accent: accentIds.length, eye: eyeIds.length },
  };
}

/**
 * Neighbour-majority smoothing: specular highlights on the texture desaturate
 * gold into "pavé", so a couple of passes over position-welded triangle fans
 * restore the dominant region.
 */
function smoothRegions(geometry: THREE.BufferGeometry, regions: Uint8Array, triCount: number) {
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const map = new Map<string, number[]>();
  const key = (i: number) =>
    `${Math.round(pos.getX(i) * 4096)},${Math.round(pos.getY(i) * 4096)},${Math.round(
      pos.getZ(i) * 4096,
    )}`;
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const h = key(t * 3 + k);
      const list = map.get(h);
      if (list) list.push(t);
      else map.set(h, [t]);
    }
  }

  const tally = new Int32Array(3);
  for (let pass = 0; pass < CONFIG.regions.smoothingPasses; pass++) {
    const next = regions.slice();
    for (const list of map.values()) {
      if (list.length < 3) continue;
      tally.fill(0);
      for (const t of list) {
        const r = regions[t] ?? 0;
        tally[r] = (tally[r] ?? 0) + 1;
      }
      let best = 0;
      if ((tally[1] ?? 0) > (tally[best] ?? 0)) best = 1;
      if ((tally[2] ?? 0) > (tally[best] ?? 0)) best = 2;
      // Only override when the majority is decisive.
      if ((tally[best] ?? 0) >= list.length * 0.72) {
        for (const t of list) next[t] = best;
      }
    }
    regions.set(next);
  }
}
