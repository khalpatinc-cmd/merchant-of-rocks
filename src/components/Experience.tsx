import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { CONFIG } from "@/lib/config";
import {
  FILL_LIGHT_POSITION,
  KEY_LIGHT_INTENSITY,
  KEY_LIGHT_POSITION,
  RIM_LIGHT_POSITION,
} from "@/lib/keyLight";
import { useToyStore } from "@/lib/store";
import { THEMES } from "@/lib/themes";
import { setThemeTarget, themeRuntime, updateThemeTween } from "@/lib/themeTween";
import { useDevStats } from "@/lib/devStats";
import { Pendant } from "./Pendant";

/** Advances the theme tween once per frame, before anything reads it. */
function ThemeDriver() {
  const rim = useRef<THREE.DirectionalLight>(null);
  useFrame((_, delta) => {
    updateThemeTween(delta * 1000);
    if (rim.current) {
      rim.current.color.copy(themeRuntime.rim);
      rim.current.intensity = 1.35 * themeRuntime.flash;
    }
  });
  return (
    <>
      <ambientLight intensity={0.22} />
      <directionalLight
        position={KEY_LIGHT_POSITION}
        intensity={KEY_LIGHT_INTENSITY}
        color="#fff6ea"
      />
      <directionalLight position={FILL_LIGHT_POSITION} intensity={0.55} color="#cfe0ff" />
      <directionalLight ref={rim} position={RIM_LIGHT_POSITION} intensity={1.35} />
    </>
  );
}

/**
 * Pulls the camera back on tall, narrow screens until CONFIG.camera.minHalfWidth
 * fits across, so a phone shows the whole bird, and shifts it so the chain
 * clears the title. Wide screens keep the configured camera.
 */
function CameraFit() {
  const size = useThree((s) => s.size);
  const shiftBird = useToyStore((s) => s.shiftBird);
  const target = useMemo(() => {
    const baseZ = CONFIG.camera.position[2];
    const baseX = CONFIG.camera.position[0];
    if (size.height === 0) return { x: baseX, z: baseZ };
    const aspect = size.width / size.height;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(CONFIG.camera.fov / 2));
    const needed = CONFIG.camera.minHalfWidth / (halfTan * aspect);
    if (needed <= baseZ) return { x: baseX, z: baseZ };
    return { x: baseX - (shiftBird ? CONFIG.camera.narrowShiftX : 0), z: needed };
  }, [size.width, size.height, shiftBird]);
  // Set every frame (two comparisons) so nothing that re-applies the Canvas
  // camera props can undo the fit.
  useFrame(({ camera }) => {
    if (camera.position.z !== target.z) camera.position.z = target.z;
    if (camera.position.x !== target.x) camera.position.x = target.x;
  });
  return null;
}

function DevStatsProbe() {
  const { gl } = useThree();
  const set = useDevStats((s) => s.set);
  const acc = useRef({ t: 0, frames: 0 });
  useFrame((_, delta) => {
    const a = acc.current;
    a.t += delta;
    a.frames++;
    if (a.t >= 0.25) {
      set({
        fps: Math.round(a.frames / a.t),
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      });
      a.t = 0;
      a.frames = 0;
    }
  });
  return null;
}

export function Experience() {
  const theme = useToyStore((s) => s.theme);
  const [dpr, setDpr] = useState(1.5);
  const [quality, setQuality] = useState(1);
  const setStats = useDevStats((s) => s.set);
  const setGl = useToyStore((s) => s.setGl);

  useEffect(() => {
    setThemeTarget(theme);
  }, [theme]);

  useEffect(() => {
    setStats({ dpr, quality });
  }, [dpr, quality, setStats]);

  const t = THEMES[theme];

  return (
    <Canvas
      dpr={dpr}
      camera={{
        position: [...CONFIG.camera.position],
        fov: CONFIG.camera.fov,
        near: CONFIG.camera.near,
        far: CONFIG.camera.far,
      }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.AgXToneMapping;
        gl.toneMappingExposure = 1.15;
        // A lost context (GPU reset, driver crash, too many tabs) swaps the toy
        // for the still render and a reload button.
        gl.domElement.addEventListener("webglcontextlost", () => setGl("lost"), { once: true });
        setGl("ok");
      }}
      style={{ touchAction: "none" }}
    >
      <PerformanceMonitor
        onDecline={() => {
          setDpr((d) => Math.max(CONFIG.perf.dprRange[0], d - 0.25));
          setQuality((q) => Math.max(0.5, q - 0.15));
        }}
        onIncline={() => {
          setDpr((d) => Math.min(CONFIG.perf.dprRange[1], d + 0.25));
          setQuality((q) => Math.min(1, q + 0.1));
        }}
      />

      <ThemeDriver />
      <CameraFit />
      <DevStatsProbe />

      {/* Local procedural studio — no remote HDRIs. */}
      <Environment key={theme} resolution={256} frames={1}>
        <color attach="background" args={["#05060a"]} />
        {/* Two long strip softboxes */}
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#ffffff"
          position={[-3.4, 1.6, 1.2]}
          rotation-y={Math.PI / 2}
          scale={[7, 0.7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#eaf2ff"
          position={[3.4, 1.0, -0.6]}
          rotation-y={-Math.PI / 2}
          scale={[7, 0.55, 1]}
        />
        {/* Ring above for the pavé highlights */}
        <Lightformer
          form="ring"
          intensity={4.0}
          color="#ffffff"
          position={[0, 4.2, 1.6]}
          rotation-x={Math.PI / 2}
          scale={[3.4, 3.4, 1]}
        />
        {/* Theme-tinted rim from behind */}
        <Lightformer
          form="rect"
          intensity={2.6}
          color={t.rim}
          position={[0, 0.4, -4]}
          scale={[5, 3, 1]}
        />
      </Environment>

      <Suspense fallback={null}>
        <Pendant quality={quality} />
      </Suspense>

      <EffectComposer enableNormalPass={false}>
        <Bloom
          mipmapBlur
          intensity={CONFIG.bloom.intensity}
          luminanceThreshold={CONFIG.bloom.threshold}
          luminanceSmoothing={CONFIG.bloom.smoothing}
        />
      </EffectComposer>
    </Canvas>
  );
}
