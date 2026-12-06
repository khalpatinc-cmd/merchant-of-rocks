import { useEffect, useRef, useState } from "react";
import { motion, type MotionStyle } from "motion/react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { hydrateMuted, useToyStore } from "@/lib/store";
import { THEMES, THEME_ORDER, type ThemeId } from "@/lib/themes";
import { useDevStats } from "@/lib/devStats";
import { clink } from "@/lib/audio";
import { SITE } from "@/lib/site";
import { Credit } from "./Credit";

export function UI() {
  const theme = useToyStore((s) => s.theme);
  const setTheme = useToyStore((s) => s.setTheme);
  const muted = useToyStore((s) => s.muted);
  const toggleMuted = useToyStore((s) => s.toggleMuted);
  const requestReset = useToyStore((s) => s.requestReset);
  const hasInteracted = useToyStore((s) => s.hasInteracted);
  const gemCount = useToyStore((s) => s.gemCount);
  const debugMode = useToyStore((s) => s.debugMode);
  const regionDebug = useToyStore((s) => s.regionDebug);
  const reducedMotion = useToyStore((s) => s.reducedMotion);
  const gl = useToyStore((s) => s.gl);
  /** Controls that only make sense while the 3D toy is running. */
  const toyLive = gl !== "unavailable" && gl !== "lost";
  const stats = useDevStats();
  const groupRef = useRef<HTMLDivElement>(null);
  const [spins, setSpins] = useState(0);

  const t = THEMES[theme];

  useEffect(() => {
    hydrateMuted();
    const store = useToyStore.getState();
    store.setDebugAllowed(new URLSearchParams(window.location.search).has("debug"));
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => useToyStore.getState().setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Keyboard: 1–4 themes, M mute. D dev overlay and R region debug only with ?debug.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const idx = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
      if (idx >= 0) {
        const id = THEME_ORDER[idx];
        if (id) useToyStore.getState().setTheme(id);
        return;
      }
      const { debugAllowed } = useToyStore.getState();
      if (debugAllowed && e.code === "KeyD") useToyStore.getState().toggleDebug();
      if (debugAllowed && e.code === "KeyR") useToyStore.getState().toggleRegionDebug();
      if (e.code === "KeyM") useToyStore.getState().toggleMuted();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (id: ThemeId) => {
    setTheme(id);
    clink.unlock();
    if (!useToyStore.getState().muted) clink.play(0.5);
  };

  // Arrow-key navigation inside the radiogroup.
  const onGroupKeyDown = (e: React.KeyboardEvent) => {
    const i = THEME_ORDER.indexOf(theme);
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % THEME_ORDER.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = (i - 1 + THEME_ORDER.length) % THEME_ORDER.length;
    if (next < 0) return;
    e.preventDefault();
    const id = THEME_ORDER[next];
    if (!id) return;
    pick(id);
    const btn = groupRef.current?.querySelectorAll<HTMLButtonElement>("button")[next];
    btn?.focus();
  };

  const chrome: React.CSSProperties = {
    color: t.fg,
    fontFamily: t.font,
    borderRadius: `${Math.min(t.radius, 24)}px`,
    background: t.surface,
    border: `1px solid ${t.fg}1f`,
    backdropFilter: "blur(10px)",
    transition: "background 700ms ease, color 700ms ease, border-radius 700ms ease",
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 select-none"
      style={
        {
          fontFamily: t.font,
          color: t.fg,
          transition: "color 700ms ease",
          "--mor-accent": t.accent,
        } as React.CSSProperties
      }
    >
      {/* Title, collection, and what this is to Dodo Payments */}
      <div className="absolute left-5 top-5 max-w-[calc(100%-6.5rem)] sm:left-8 sm:top-7">
        <h1
          className="text-[15px] font-semibold tracking-[0.16em] uppercase sm:text-[17px]"
          style={{ fontFamily: t.font }}
        >
          Merchant of Rocks
        </h1>
        {/* On phones this wraps before the collection name, clear of the chain. */}
        <p className="mt-1 max-w-[190px] text-[11px] tracking-[0.22em] uppercase opacity-55 sm:max-w-none">
          Dodo Payments{"\u00a0"}· {t.label}
        </p>
        <p
          className="mt-2 max-w-[178px] text-[12px] leading-[1.45] text-pretty sm:max-w-[34ch]"
          style={{ opacity: 0.72 }}
        >
          {SITE.status}
        </p>
      </div>

      {toyLive && (
        <>
          {/* Reset */}
          <motion.button
            type="button"
            onClick={() => {
              clink.unlock();
              setSpins((n) => n + 1);
              requestReset();
            }}
            aria-label="Reset the pendant to the centre"
            className="hit-44 focus-ring pointer-events-auto absolute bottom-[4.75rem] left-1/2 grid h-10 w-10 -translate-x-1/2 place-items-center"
            style={{ ...chrome, opacity: 0.85 } as MotionStyle}
            initial={false}
            whileHover={{ scale: 1.06, opacity: 1 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 520, damping: 18, mass: 0.6 }}
          >
            <motion.span
              className="grid place-items-center"
              animate={{ rotate: reducedMotion ? 0 : spins * -360 }}
              transition={{ type: "spring", stiffness: 140, damping: 13, mass: 0.9 }}
            >
              <RotateCcw size={16} />
            </motion.span>
          </motion.button>

          {/* Sound */}
          <button
            type="button"
            onClick={() => {
              clink.unlock();
              toggleMuted();
            }}
            aria-pressed={muted}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="hit-44 focus-ring pointer-events-auto absolute right-5 top-5 grid h-10 w-10 place-items-center transition-opacity hover:opacity-100 sm:right-8 sm:top-7"
            style={{ ...chrome, opacity: 0.85 }}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          {/* Theme switcher */}
          <div
            ref={groupRef}
            role="radiogroup"
            aria-label="Colour theme"
            onKeyDown={onGroupKeyDown}
            className="pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-1 p-1 sm:bottom-8"
            style={chrome}
          >
            {THEME_ORDER.map((id, i) => {
              const item = THEMES[id];
              const active = id === theme;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={item.label}
                  tabIndex={active ? 0 : -1}
                  onClick={() => pick(id)}
                  className="hit-44 focus-ring relative inline-flex min-w-11 items-center justify-center px-3 py-2 text-[11px] font-medium tracking-[0.12em] uppercase transition-colors sm:min-w-0 sm:px-4"
                  style={{
                    borderRadius: `${Math.min(item.radius, 20)}px`,
                    background: active ? item.accent : "transparent",
                    color: active ? "#0b0b0d" : t.fg,
                    opacity: active ? 1 : 0.62,
                  }}
                >
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </button>
              );
            })}
          </div>

          {/*
            Centred hint, up to 1280 px: gone after the first drag. Keys are
            only mentioned to a mouse user. Below 1280 px the bottom-left hint
            would run under the switcher.
          */}
          <div
            aria-hidden={hasInteracted}
            className="absolute bottom-[8.25rem] left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] tracking-[0.14em] uppercase xl:hidden"
            style={{
              opacity: hasInteracted ? 0 : 0.7,
              transition: "opacity 160ms cubic-bezier(.4, 0, 1, 1)",
            }}
          >
            <span>Drag and fling the bird</span>
            <span className="hidden pointer-fine:inline"> · Space to toss · 1–4 themes</span>
          </div>

          {/* Desktop hint, from 1280 px */}
          <div
            className="absolute bottom-6 left-5 hidden text-[11px] tracking-[0.14em] uppercase xl:block"
            style={{ transition: "opacity 500ms ease", opacity: hasInteracted ? 0.55 : 0.7 }}
          >
            Drag & fling the bird · Space to toss · 1–4 themes
          </div>

          {/* Stone count */}
          {gemCount > 0 && (
            <div className="absolute bottom-[3.375rem] right-5 hidden text-right text-[11px] tracking-[0.14em] uppercase tabular-nums opacity-55 md:block">
              {gemCount.toLocaleString("en-GB")} stones set
            </div>
          )}
        </>
      )}

      {/* Studio credit: a corner of its own, last in the reading order */}
      <Credit color={t.fg} className="absolute right-3 bottom-[74px] opacity-75 md:bottom-[10px]" />

      {/* Dev overlay (?debug only) */}
      {debugMode && (
        <div
          className="pointer-events-none absolute right-5 top-20 px-3 py-2 text-[11px] leading-5"
          style={{ ...chrome, fontFamily: "ui-monospace, monospace" }}
        >
          <div>fps {stats.fps}</div>
          <div>draw calls {stats.calls}</div>
          <div>triangles {stats.triangles.toLocaleString("en-GB")}</div>
          <div>dpr {stats.dpr.toFixed(2)}</div>
          <div>quality {(stats.quality * 100).toFixed(0)}%</div>
          <div>stones {gemCount.toLocaleString("en-GB")}</div>
          <div className="opacity-60">R region view · D close</div>
        </div>
      )}
      {regionDebug && (
        <div
          className="pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 px-3 py-2 text-[11px] tracking-[0.14em] uppercase"
          style={chrome}
        >
          Region debug — blue pavé · orange accent · green eye
        </div>
      )}
    </div>
  );
}
