import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { CONFIG } from "@/lib/config";
import { Rope } from "@/lib/rope";
import { useDodoModel } from "@/lib/useDodoModel";
import { useToyStore } from "@/lib/store";
import { themeRuntime } from "@/lib/themeTween";
import { clink } from "@/lib/audio";
import { Chain } from "./Chain";
import { Pave } from "./Pave";
import { Flares } from "./Flares";

const UP = new THREE.Vector3(0, 1, 0);

export function Pendant({ quality }: { quality: number }) {
  const model = useDodoModel();
  const { camera, gl } = useThree();
  const setGemCount = useToyStore((s) => s.setGemCount);
  const markInteracted = useToyStore((s) => s.markInteracted);
  const regionDebug = useToyStore((s) => s.regionDebug);
  const resetToken = useToyStore((s) => s.resetToken);

  const rope = useMemo(() => new Rope({ ...CONFIG.rope, anchor: [...CONFIG.rope.anchor] }), []);
  const hangRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  useEffect(() => {
    setGemCount(model.gems.count);
  }, [model.gems.count, setGemCount]);

  // --- materials ----------------------------------------------------------
  const materials = useMemo(() => {
    const paveBase = new THREE.MeshPhysicalMaterial({
      map: model.luminanceMap,
      color: new THREE.Color(themeRuntime.metal),
      metalness: 0.95,
      roughness: 0.29,
      envMapIntensity: 1.25,
    });
    const accent = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRuntime.accent),
      metalness: 1,
      roughness: 0.2,
      envMapIntensity: 1.4,
    });
    const eye = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRuntime.eye),
      metalness: 0,
      roughness: 0.04,
      ior: 2.4,
      specularIntensity: 1,
      envMapIntensity: 1.8,
    });
    return [paveBase, accent, eye];
  }, [model.luminanceMap]);

  const bailMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(themeRuntime.chain),
        metalness: 1,
        roughness: 0.16,
        envMapIntensity: 1.5,
      }),
    [],
  );

  const debugMaterial = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);

  useEffect(
    () => () => {
      materials.forEach((m) => m.dispose());
      bailMaterial.dispose();
      debugMaterial.dispose();
    },
    [materials, bailMaterial, debugMaterial],
  );

  // --- interaction state --------------------------------------------------
  const drag = useRef({
    active: false,
    pointerId: -1,
    target: new THREE.Vector3(),
    follow: new THREE.Vector3(),
    history: [] as Array<{ t: number; x: number; y: number }>,
  });
  const spin = useRef({ yaw: CONFIG.model.defaultYaw, vel: 0 });
  /** Eases 1 -> 0 after a RESET; stiffens the twist spring while it snaps home. */
  const resetBoost = useRef(0);
  const swing = useRef({ lastVx: 0 });

  const picker = useMemo(
    () => ({
      raycaster: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      hit: new THREE.Vector3(),
    }),
    [],
  );

  const toWorld = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    picker.ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    picker.raycaster.setFromCamera(picker.ndc, camera);
    picker.raycaster.ray.intersectPlane(picker.plane, picker.hit);
    return picker.hit;
  };

  // Cursor over the bird, for a mouse: grab on hover, grabbing while held.
  const hovering = useRef(false);
  const setCursor = (c: "" | "grab" | "grabbing") => {
    gl.domElement.style.cursor = c;
  };

  const beginDrag = (clientX: number, clientY: number, pointerId: number) => {
    const d = drag.current;
    d.active = true;
    setCursor("grabbing");
    d.pointerId = pointerId;
    const tail = rope.tail;
    d.follow.set(tail[0], tail[1], tail[2]);
    d.target.copy(toWorld(clientX, clientY));
    d.history = [{ t: performance.now(), x: d.target.x, y: d.target.y }];
    rope.grab(tail[0], tail[1], tail[2]);
    markInteracted();
    clink.unlock();
    if (!useToyStore.getState().muted) clink.play(0.6);
  };

  const endDrag = () => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    setCursor(hovering.current ? "grab" : "");
    const now = performance.now();
    const window = CONFIG.interaction.velocityWindow * 1000;
    const recent = d.history.filter((h) => now - h.t <= window);
    const first = recent[0];
    const last = recent[recent.length - 1];
    let vx = 0;
    let vy = 0;
    if (first && last && last.t > first.t) {
      const dt = (last.t - first.t) / 1000;
      vx = ((last.x - first.x) / dt) * CONFIG.interaction.flingScale;
      vy = ((last.y - first.y) / dt) * CONFIG.interaction.flingScale;
    }
    const speed = Math.hypot(vx, vy);
    const max = CONFIG.interaction.maxFlingSpeed;
    if (speed > max) {
      vx = (vx / speed) * max;
      vy = (vy / speed) * max;
    }
    rope.release(vx, vy, 0);
    // Reduced motion: the fling still swings the chain, but the bird doesn't spin.
    if (!useToyStore.getState().reducedMotion) {
      spin.current.vel += -vx * CONFIG.interaction.twistFromFling;
    }
    if (!useToyStore.getState().muted) clink.play(Math.min(1, 0.4 + speed / 6));
  };

  // Window-level move/up so a fast fling that leaves the element still lands.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active || e.pointerId !== d.pointerId) return;
      d.target.copy(toWorld(e.clientX, e.clientY));
      d.history.push({ t: performance.now(), x: d.target.x, y: d.target.y });
      if (d.history.length > 24) d.history.shift();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === drag.current.pointerId) endDrag();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      markInteracted();
      clink.unlock();
      const dir = Math.random() > 0.5 ? 1 : -1;
      rope.applyTailImpulse(
        dir * CONFIG.interaction.tossImpulse,
        CONFIG.interaction.tossImpulse * 0.55,
        0,
      );
      if (!useToyStore.getState().reducedMotion) {
        spin.current.vel += -dir * CONFIG.interaction.twistFromFling * 1.4;
      }
      if (!useToyStore.getState().muted) clink.play(0.8);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // RESET: drop any drag, spring the rope back to its rest pose and unwind the twist.
  useEffect(() => {
    if (resetToken === 0) return;
    drag.current.active = false;
    drag.current.pointerId = -1;
    drag.current.history = [];
    rope.startRecenter();
    const s = spin.current;
    if (useToyStore.getState().reducedMotion) {
      // Reduced motion: face front at once instead of spinning back.
      s.yaw = CONFIG.model.defaultYaw;
      s.vel = 0;
      resetBoost.current = 0;
    } else {
      // Kick the torsion the short way round so the spin overshoots once, then settles.
      const offset = s.yaw - CONFIG.model.defaultYaw;
      s.vel = -Math.sign(offset || 1) * Math.min(3.2, 1.2 + Math.abs(offset) * 1.6);
      resetBoost.current = 1;
    }
    clink.unlock();
    if (!useToyStore.getState().muted) clink.play(0.75);
  }, [resetToken, rope]);

  // --- per-frame ----------------------------------------------------------
  const frameScratch = useMemo(
    () => ({ dir: new THREE.Vector3(), quat: new THREE.Quaternion() }),
    [],
  );

  useFrame((_, delta) => {
    const d = drag.current;
    // Reduced motion: no idle sway. The pendant only moves when it is moved.
    rope.wind = d.active || useToyStore.getState().reducedMotion ? 0 : CONFIG.rope.windAmplitude;
    if (d.active) {
      d.follow.lerp(d.target, CONFIG.interaction.followLerp);
      rope.moveGrab(d.follow.x, d.follow.y, 0);
    }
    rope.update(delta);

    const hang = hangRef.current;
    if (hang) {
      const [tx, ty, tz] = rope.tail;
      hang.position.set(tx, ty, tz);
      const [dx, dy, dz] = rope.tailDirection;
      // Pendant "up" points back along the last rope segment.
      frameScratch.dir.set(-dx, -dy, -dz).normalize();
      frameScratch.quat.setFromUnitVectors(UP, frameScratch.dir);
      hang.quaternion.slerp(frameScratch.quat, 1 - Math.exp(-18 * delta));
    }

    // Damped torsional spring around the hang axis.
    const s = spin.current;
    resetBoost.current *= Math.exp(-2.4 * delta);
    if (resetBoost.current < 0.001) resetBoost.current = 0;
    const boost = resetBoost.current;
    const accel =
      -CONFIG.interaction.twistSpring * (1 + 4.5 * boost) * (s.yaw - CONFIG.model.defaultYaw) -
      CONFIG.interaction.twistDamping * (1 + 2.6 * boost) * s.vel;
    s.vel += accel * delta;
    s.yaw += s.vel * delta;
    if (spinRef.current) spinRef.current.rotation.y = s.yaw;

    // Release the recenter spring once the pendant has actually settled.
    if (rope.recentered && rope.restError < 0.012 && Math.abs(s.vel) < 0.06) {
      rope.stopRecenter();
    }

    // Swing-reversal clinks.
    const vx = rope.tailVelocity[0];
    if (!useToyStore.getState().muted && Math.sign(vx) !== Math.sign(swing.current.lastVx)) {
      const mag = Math.abs(swing.current.lastVx);
      if (mag > 0.45) clink.play(Math.min(1, mag / 3.2));
    }
    swing.current.lastVx = vx;

    // Theme-driven material colours.
    const [paveBase, accent, eye] = materials as [
      THREE.MeshPhysicalMaterial,
      THREE.MeshPhysicalMaterial,
      THREE.MeshPhysicalMaterial,
    ];
    paveBase.color.copy(themeRuntime.metal);
    paveBase.envMapIntensity = 1.25 * themeRuntime.flash;
    accent.color.copy(themeRuntime.accent);
    accent.envMapIntensity = 1.4 * themeRuntime.flash;
    eye.color.copy(themeRuntime.eye);
    eye.envMapIntensity = 1.8 * themeRuntime.flash;
    bailMaterial.color.copy(themeRuntime.chain);
  });

  return (
    <>
      <Chain rope={rope} />
      <group ref={hangRef}>
        {/* Bail: rigidly links the head attach point to the rope end node. */}
        <mesh
          material={bailMaterial}
          position={[0, CONFIG.bail.radius * 0.82, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[CONFIG.bail.radius, CONFIG.bail.tube, 10, 22]} />
        </mesh>

        <group ref={spinRef}>
          <group rotation={[CONFIG.model.defaultPitch, 0, 0]}>
            <mesh
              geometry={model.geometry}
              material={materials}
              visible={!regionDebug}
              castShadow={false}
            />
            {regionDebug && <mesh geometry={model.debugGeometry} material={debugMaterial} />}
            {!regionDebug && <Pave gems={model.gems} quality={quality} />}
            {!regionDebug && <Flares gems={model.gems} />}

            {/* Invisible grab volume — generous, so flings are easy to start. */}
            <mesh
              position={[0, -0.5, 0]}
              onPointerOver={() => {
                hovering.current = true;
                if (!drag.current.active) setCursor("grab");
              }}
              onPointerOut={() => {
                hovering.current = false;
                if (!drag.current.active) setCursor("");
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.target as Element | null)?.releasePointerCapture?.(e.pointerId);
                beginDrag(e.clientX, e.clientY, e.pointerId);
              }}
            >
              <sphereGeometry args={[0.62, 16, 12]} />
              <meshBasicMaterial visible={false} depthWrite={false} />
            </mesh>
          </group>
        </group>
      </group>
    </>
  );
}
