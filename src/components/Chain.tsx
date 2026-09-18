import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CONFIG } from "@/lib/config";
import type { Rope } from "@/lib/rope";
import { themeRuntime } from "@/lib/themeTween";

const FORWARD = new THREE.Vector3(0, 0, 1);

/**
 * Cuban-style chain: flattened, slightly twisted tori instanced along a
 * Catmull-Rom curve through the Verlet rope nodes, alternate links rolled 90 degrees.
 */
export function Chain({ rope }: { rope: Rope }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => {
    const g = new THREE.TorusGeometry(CONFIG.chain.linkRadius, CONFIG.chain.tubeRadius, 6, 14);
    g.scale(1, CONFIG.chain.flatten, 1);
    g.rotateZ(CONFIG.chain.twist);
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(themeRuntime.chain),
        metalness: 1,
        roughness: 0.17,
        envMapIntensity: 1.5,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const scratch = useMemo(
    () => ({
      points: Array.from({ length: rope.count }, () => new THREE.Vector3()),
      matrix: new THREE.Matrix4(),
      quat: new THREE.Quaternion(),
      roll: new THREE.Quaternion(),
      pos: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      scale: new THREE.Vector3(1, 1, 1),
    }),
    [rope.count],
  );

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < rope.count; i++) {
      scratch.points[i]!.set(
        rope.pos[i * 3] ?? 0,
        rope.pos[i * 3 + 1] ?? 0,
        rope.pos[i * 3 + 2] ?? 0,
      );
    }
    const curve = new THREE.CatmullRomCurve3(scratch.points, false, "catmullrom", 0.5);
    const n = CONFIG.chain.links;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      curve.getPoint(u, scratch.pos);
      curve.getTangent(u, scratch.tan).normalize();
      scratch.quat.setFromUnitVectors(FORWARD, scratch.tan);
      scratch.roll.setFromAxisAngle(FORWARD, i % 2 === 0 ? 0 : Math.PI / 2);
      scratch.quat.multiply(scratch.roll);
      scratch.matrix.compose(scratch.pos, scratch.quat, scratch.scale);
      mesh.setMatrixAt(i, scratch.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    material.color.copy(themeRuntime.chain);
    material.envMapIntensity = 1.5 * themeRuntime.flash;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, CONFIG.chain.links]}
      frustumCulled={false}
    />
  );
}
