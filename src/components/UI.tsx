import { useEffect, useRef, useState } from "react";
import { motion, type MotionStyle } from "motion/react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { hydrateMuted, useToyStore } from "@/lib/store";
import { THEMES, THEME_ORDER, type ThemeId } from "@/lib/themes";
import { useDevStats } from "@/lib/devStats";
import { clink } from "@/lib/audio";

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
  const stats = useDevStats();
  const groupRef = useRef<HTMLDivElement>(null);
  const [spins, setSpins] = useState(0);

  const t = THEMES[theme];

  useEffect(() => {
    hydrateMuted();
  }, []);

  // Keyboard: 1–4 themes, D dev overlay, R region debug.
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
      if (e.code === "KeyD") useToyStore.getState().toggleDebug();
      if (e.code === "KeyR") useToyStore.getState().toggleRegionDebug();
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
      style={{ fontFamily: t.font, color: t.fg, transition: "color 700ms ease" }}
    >
      {/* Title */}
      <div className="absolute left-5 top-5 sm:left-8 sm:top-7">
        <h1
          className="text-[15px] font-semibold tracking-[0.16em] uppercase sm:text-[17px]"
          style={{ fontFamily: t.font }}
        >
          Merchant of Rocks
        </h1>
        <p className="mt-1 text-[11px] tracking-[0.22em] uppercase opacity-55">
          Dodo Payments · {t.label}
        </p>
      </div>

      {/* Reset */}
      <motion.button
        type="button"
        onClick={() => {
          clink.unlock();
          setSpins((n) => n + 1);
          requestReset();
        }}
        aria-label="Reset the pendant to the centre"
        className="pointer-events-auto absolute bottom-[4.75rem] left-1/2 grid h-10 w-10 -translate-x-1/2 place-items-center focus:outline-none focus-visible:ring-2"
        style={{ ...chrome, opacity: 0.85 } as MotionStyle}
        initial={false}
        whileHover={{ scale: 1.06, opacity: 1 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: "spring", stiffness: 520, damping: 18, mass: 0.6 }}
      >
        <motion.span
          className="grid place-items-center"
          animate={{ rotate: spins * -360 }}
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
        className="pointer-events-auto absolute right-5 top-5 grid h-10 w-10 place-items-center transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 sm:right-8 sm:top-7"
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
              tabIndex={active ? 0 : -1}
              onClick={() => pick(id)}
              className="relative px-3 py-2 text-[11px] font-medium tracking-[0.12em] uppercase transition-colors focus:outline-none focus-visible:ring-2 sm:px-4"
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

      {/* Hint */}
      <div
        className="absolute bottom-6 left-5 hidden text-[11px] tracking-[0.14em] uppercase opacity-55 md:block"
        style={{ transition: "opacity 500ms ease", opacity: hasInteracted ? 0.35 : 0.7 }}
      >
        Drag & fling the bird · Space to toss · 1–4 themes
      </div>

      {/* Stone count */}
      <div className="absolute bottom-6 right-5 hidden text-right text-[11px] tracking-[0.14em] uppercase opacity-55 md:block">
        {gemCount.toLocaleString()} stones set
      </div>

      {/* Dev overlay */}
      {debugMode && (
        <div
          className="pointer-events-none absolute right-5 top-20 px-3 py-2 text-[11px] leading-5"
          style={{ ...chrome, fontFamily: "ui-monospace, monospace" }}
        >
          <div>fps {stats.fps}</div>
          <div>draw calls {stats.calls}</div>
          <div>triangles {stats.triangles.toLocaleString()}</div>
          <div>dpr {stats.dpr.toFixed(2)}</div>
          <div>quality {(stats.quality * 100).toFixed(0)}%</div>
          <div>stones {gemCount.toLocaleString()}</div>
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
