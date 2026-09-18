import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CONFIG } from "@/lib/config";
import { createGemGeometry } from "@/lib/gemGeometry";
import { KEY_LIGHT_DIR } from "@/lib/keyLight";
import type { GemSamples } from "@/lib/sampleGems";
import { themeRuntime } from "@/lib/themeTween";

interface Props {
  gems: GemSamples;
  /** 0..1 fraction of stones drawn — the perf monitor can dial this down. */
  quality: number;
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Every pavé stone in a single InstancedMesh. The sparkle is a shader-side
 * emissive specular spike keyed to the shared studio light, gated by a
 * per-instance random phase so the field twinkles instead of pulsing.
 */
export function Pave({ gems, quality }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => createGemGeometry(CONFIG.pave.radius), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uKeyDir: { value: new THREE.Vector3().copy(KEY_LIGHT_DIR) },
      uSparkle: { value: new THREE.Color("#ffffff") },
      uGain: { value: CONFIG.pave.sparkle.gain as number },
    }),
    [],
  );

  const material = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRuntime.gem),
      metalness: 0,
      roughness: CONFIG.pave.roughness,
      ior: CONFIG.pave.ior,
      specularIntensity: CONFIG.pave.specularIntensity,
      envMapIntensity: CONFIG.pave.envMapIntensity,
      reflectivity: 1,
      flatShading: true,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           attribute float aPhase;
           varying float vPhase;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           vPhase = aPhase;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           varying float vPhase;
           uniform float uTime;
           uniform vec3 uKeyDir;
           uniform vec3 uSparkle;
           uniform float uGain;`,
        )
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
           vec3 Vdir = normalize( vViewPosition );
           vec3 Rdir = reflect( -Vdir, normal );
           float spec = pow( clamp( dot( Rdir, normalize( uKeyDir ) ), 0.0, 1.0 ), ${CONFIG.pave.sparkle.power.toFixed(
             1,
           )} );
           float cycle = sin( 6.2831853 * ( uTime * ${CONFIG.pave.sparkle.speed.toFixed(
             3,
           )} + vPhase ) );
           float twinkle = pow( max( cycle, 0.0 ), ${(1 / CONFIG.pave.sparkle.duty).toFixed(1)} );
           // Clamped so only the peaks push past the bloom threshold.
           gl_FragColor.rgb += min( uSparkle * spec * twinkle * uGain, vec3( 1.6 ) );`,
        );
    };
    return m;
  }, [uniforms]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  // Fill instance matrices + phase attribute once per sample set.
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const roll = new THREE.Quaternion();
    const n = new THREE.Vector3();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();

    for (let i = 0; i < gems.count; i++) {
      p.set(gems.positions[i * 3] ?? 0, gems.positions[i * 3 + 1] ?? 0, gems.positions[i * 3 + 2] ?? 0);
      n.set(gems.normals[i * 3] ?? 0, gems.normals[i * 3 + 1] ?? 1, gems.normals[i * 3 + 2] ?? 0);
      q.setFromUnitVectors(UP, n);
      roll.setFromAxisAngle(UP, gems.rolls[i] ?? 0);
      q.multiply(roll);
      const k = gems.scales[i] ?? 1;
      s.set(k, k, k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.geometry.setAttribute("aPhase", new THREE.InstancedBufferAttribute(gems.phases, 1));
    mesh.computeBoundingSphere();
  }, [gems, geometry]);

  useFrame(({ clock, camera }) => {
    uniforms.uTime.value = clock.elapsedTime;
    // Key light direction in view space — matches the real directional light.
    uniforms.uKeyDir.value.copy(KEY_LIGHT_DIR).transformDirection(camera.matrixWorldInverse);
    uniforms.uGain.value = CONFIG.pave.sparkle.gain * themeRuntime.flash;
    material.color.copy(themeRuntime.gem);
    material.envMapIntensity = CONFIG.pave.envMapIntensity * themeRuntime.flash;
    const mesh = ref.current;
    if (mesh) mesh.count = Math.max(1, Math.floor(gems.count * quality));
  });

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, gems.count]}
      frustumCulled={false}
    />
  );
}
