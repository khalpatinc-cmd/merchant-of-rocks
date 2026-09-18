import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CONFIG } from "@/lib/config";
import { KEY_LIGHT_DIR } from "@/lib/keyLight";
import type { GemSamples } from "@/lib/sampleGems";
import { themeRuntime } from "@/lib/themeTween";

/** 4-point star sprite, drawn once into a canvas texture. */
function makeStarTexture() {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, S, S);
  const half = S / 2;

  const spike = (w: number, h: number) => {
    const g = ctx.createLinearGradient(half - h, half, half + h, half);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(half - h, half);
    ctx.lineTo(half, half - w);
    ctx.lineTo(half + h, half);
    ctx.lineTo(half, half + w);
    ctx.closePath();
    ctx.fill();
  };

  spike(3.2, half); // horizontal
  ctx.save();
  ctx.translate(half, half);
  ctx.rotate(Math.PI / 2);
  ctx.translate(-half, -half);
  spike(3.2, half); // vertical
  ctx.restore();

  const core = ctx.createRadialGradient(half, half, 0, half, half, S * 0.16);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface Flare {
  life: number;
  max: number;
  strength: number;
}

/**
 * Camera-facing star flares. A CPU pass scores a rotating window of stones by
 * how closely their world normal matches the key-light half vector; the best
 * few spawn a short additive flare from a fixed pool.
 */
export function Flares({ gems }: { gems: GemSamples }) {
  const group = useRef<THREE.Group>(null);
  const sprites = useRef<THREE.Sprite[]>([]);
  const texture = useMemo(makeStarTexture, []);

  const materials = useMemo(
    () =>
      Array.from(
        { length: CONFIG.flares.poolSize },
        () =>
          new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0,
            color: new THREE.Color("#ffffff"),
          }),
      ),
    [texture],
  );

  const pool = useMemo<Flare[]>(
    () => Array.from({ length: CONFIG.flares.poolSize }, () => ({ life: 0, max: 0, strength: 0 })),
    [],
  );

  useEffect(
    () => () => {
      texture.dispose();
      materials.forEach((m) => m.dispose());
    },
    [texture, materials],
  );

  const scratch = useMemo(
    () => ({
      keyLocal: new THREE.Vector3(),
      camLocal: new THREE.Vector3(),
      inverse: new THREE.Matrix4(),
      view: new THREE.Vector3(),
      half: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      point: new THREE.Vector3(),
      cursor: 0,
      frame: 0,
    }),
    [],
  );

  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;

    // --- fade running flares ---------------------------------------------
    for (let i = 0; i < pool.length; i++) {
      const f = pool[i]!;
      const sprite = sprites.current[i];
      if (!sprite) continue;
      if (f.life <= 0) {
        sprite.visible = false;
        continue;
      }
      f.life = Math.max(0, f.life - delta);
      const t = f.life / f.max;
      // Quick attack, soft release.
      const env = t > 0.75 ? (1 - t) / 0.25 : t / 0.75;
      const m = materials[i]!;
      m.opacity = env * f.strength;
      m.color.copy(themeRuntime.gem).lerp(new THREE.Color("#ffffff"), 0.72);
      const s = CONFIG.flares.size * (0.65 + env * 0.6);
      sprite.scale.setScalar(s);
      sprite.visible = true;
    }

    // --- scoring pass ------------------------------------------------------
    scratch.frame++;
    if (scratch.frame % CONFIG.flares.scanInterval !== 0) return;

    scratch.inverse.copy(g.matrixWorld).invert();
    scratch.keyLocal.copy(KEY_LIGHT_DIR).transformDirection(scratch.inverse);
    scratch.camLocal.copy(camera.position).applyMatrix4(scratch.inverse);

    let free = -1;
    for (let i = 0; i < pool.length; i++) if (pool[i]!.life <= 0) free = i;
    if (free < 0) return;

    let bestScore: number = CONFIG.flares.threshold;
    let bestIndex = -1;
    const batch = Math.min(CONFIG.flares.scanBatch, gems.count);
    for (let k = 0; k < batch; k++) {
      const i = (scratch.cursor + k) % gems.count;
      scratch.point.set(
        gems.positions[i * 3] ?? 0,
        gems.positions[i * 3 + 1] ?? 0,
        gems.positions[i * 3 + 2] ?? 0,
      );
      scratch.normal.set(
        gems.normals[i * 3] ?? 0,
        gems.normals[i * 3 + 1] ?? 1,
        gems.normals[i * 3 + 2] ?? 0,
      );
      scratch.view.copy(scratch.camLocal).sub(scratch.point).normalize();
      scratch.half.copy(scratch.view).add(scratch.keyLocal).normalize();
      const score = scratch.normal.dot(scratch.half);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    scratch.cursor = (scratch.cursor + batch) % gems.count;

    if (bestIndex >= 0) {
      const sprite = sprites.current[free];
      if (!sprite) return;
      sprite.position.set(
        gems.positions[bestIndex * 3] ?? 0,
        gems.positions[bestIndex * 3 + 1] ?? 0,
        gems.positions[bestIndex * 3 + 2] ?? 0,
      );
      const f = pool[free]!;
      f.max = CONFIG.flares.minLife + Math.random() * (CONFIG.flares.maxLife - CONFIG.flares.minLife);
      f.life = f.max;
      f.strength = 0.55 + (bestScore - CONFIG.flares.threshold) * 90;
    }
  });

  return (
    <group ref={group}>
      {materials.map((m, i) => (
        <sprite
          key={i}
          ref={(el) => {
            if (el) sprites.current[i] = el;
          }}
          material={m}
          visible={false}
          scale={0.0001}
        />
      ))}
    </group>
  );
}
