import { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { CONFIG, isMobileDevice } from "./config";
import { classifyRegions, type ClassifiedModel } from "./regions";
import { sampleGems, type GemSamples } from "./sampleGems";

export interface DodoModel extends ClassifiedModel {
  gems: GemSamples;
  /** ms spent classifying + sampling (shown in the dev overlay). */
  buildMs: number;
}

/**
 * Loads the GLB, bakes the node transform, re-pivots on the bail attach point
 * and runs the region classification + pavé sampling once.
 */
export function useDodoModel(): DodoModel {
  const gltf = useGLTF(CONFIG.model.url);

  return useMemo(() => {
    const t0 = performance.now();
    let mesh: THREE.Mesh | null = null;
    gltf.scene.updateWorldMatrix(true, true);
    gltf.scene.traverse((o) => {
      if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh;
    });
    if (!mesh) throw new Error("dodo.glb contains no mesh");
    const found = mesh as THREE.Mesh;

    const geometry = found.geometry.clone();
    geometry.applyMatrix4(found.matrixWorld);
    const [ax, ay, az] = CONFIG.model.attachPoint;
    geometry.translate(-ax, -ay, -az);

    const material = found.material as THREE.MeshStandardMaterial;
    const baseColor = material.map;
    if (!baseColor?.image) throw new Error("dodo.glb baseColor texture missing");

    const classified = classifyRegions(geometry, baseColor);
    const target = isMobileDevice() ? CONFIG.pave.countMobile : CONFIG.pave.countDesktop;
    const gems = sampleGems(classified.pave, target);

    return { ...classified, gems, buildMs: performance.now() - t0 };
  }, [gltf]);
}

useGLTF.preload(CONFIG.model.url);
