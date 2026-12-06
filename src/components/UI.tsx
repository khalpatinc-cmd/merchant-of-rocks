import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, type MotionStyle } from "motion/react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { hydrateMuted, useToyStore } from "@/lib/store";
import { THEMES, THEME_ORDER, type Theme, type ThemeId } from "@/lib/themes";
import { useDevStats } from "@/lib/devStats";
import { clink } from "@/lib/audio";
import { SITE } from "@/lib/site";
import { Credit } from "./Credit";

/**
 * The chrome around the bird: a rail of controls down the left edge, the words
 * on their own, and the rest of the screen for the bird.
 *
 * Phone: the rail sits halfway down the left edge; the collection, name,
 * take-home line and credit sit at the bottom. The top stays empty, so the
 * chain never meets text. From 768 px: the words move top left, the rail
 * spells out every name and what Reset and Mute do, and the stone count and
 * credit sit bottom left.
 *
 * Reading and tab order: the words, then the controls, then the credit.
 */
export function UI() {
  const theme = useToyStore((s) => s.theme);
  const debugMode = useToyStore((s) => s.debugMode);
  const regionDebug = useToyStore((s) => s.regionDebug);
  const gemCount = useToyStore((s) => s.gemCount);
  const gl = useToyStore((s) => s.gl);
  /** Controls that only make sense while the 3D toy is running. */
  const toyLive = gl !== "unavailable" && gl !== "lost";
  const stats = useDevStats();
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

  // Keyboard: 1–4 collections, M sound. D dev overlay and R region debug only with ?debug.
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

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 select-none"
      style={
        {
          fontFamily: t.font,
          color: t.fg,
          transition: "color 700ms ease",
          "--mor-accent": t.accent,
        } as CSSProperties
      }
    >
      {/* What this is. Phone: at the bottom, above the credit. From 768 px: top left. */}
      <header className="absolute inset-x-5 bottom-[calc(3.25rem+env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:left-8 md:top-7">
        <p className="text-[11px] tracking-[0.22em] uppercase" style={{ opacity: 0.72 }}>
          <span className="sr-only">Collection: </span>
          <span data-collection-name>{t.label}</span>
        </p>
        <h1 className="mt-1 text-[15px] leading-[1.25] font-semibold tracking-[0.16em] uppercase md:text-[17px]">
          Merchant of Rocks
        </h1>
        <p
          className="mt-1.5 max-w-[34ch] text-[12px] leading-[1.45] text-pretty"
          style={{ opacity: 0.72 }}
        >
          {SITE.status}
        </p>
      </header>

      {toyLive && (
        <nav
          aria-label="Pendant controls"
          className="pointer-events-auto absolute left-5 top-1/2 flex -translate-y-1/2 flex-col items-stretch gap-1 p-1 md:left-8"
          style={glass(t)}
        >
          <Switcher t={t} />
          <span aria-hidden className="mx-2 my-0.5 h-px" style={{ background: `${t.fg}26` }} />
          <ResetButton t={t} />
          <MuteButton t={t} />
        </nav>
      )}

      <Hint className="absolute inset-x-0 bottom-[calc(10.5rem+env(safe-area-inset-bottom))] text-center md:bottom-10" />

      {/* Who made it, last. From 768 px the stone count sits above it. */}
      <div className="absolute left-3 bottom-[calc(0.25rem+env(safe-area-inset-bottom))] flex flex-col items-start md:left-6 md:bottom-6">
        {toyLive && <StoneCount className="hidden px-2 md:block" />}
        <Credit color={t.fg} />
      </div>

      {/* Dev overlay (?debug only) */}
      {debugMode && (
        <div
          className="pointer-events-none absolute right-5 top-20 px-3 py-2 text-[11px] leading-5"
          style={{ ...glass(t), fontFamily: "ui-monospace, monospace" }}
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
          style={glass(t)}
        >
          Region debug — blue pavé · orange accent · green eye
        </div>
      )}
    </div>
  );
}

function glass(t: Theme): CSSProperties {
  return {
    color: t.fg,
    fontFamily: t.font,
    borderRadius: `${Math.min(t.radius, 24)}px`,
    background: t.surface,
    border: `1px solid ${t.fg}1f`,
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    transition: "background 700ms ease, color 700ms ease, border-radius 700ms ease",
  };
}

/**
 * Before the bird has loaded: says so. Then how to play, until the first drag.
 * The keys are only mentioned to a mouse user.
 */
function Hint({ className = "" }: { className?: string }) {
  const gemCount = useToyStore((s) => s.gemCount);
  const hasInteracted = useToyStore((s) => s.hasInteracted);
  const gl = useToyStore((s) => s.gl);
  if (gl === "unavailable" || gl === "lost") return null;
  const ready = gemCount > 0;
  return (
    <div
      aria-live="polite"
      aria-hidden={hasInteracted}
      className={`text-[11px] tracking-[0.14em] uppercase ${className}`}
      style={{
        opacity: hasInteracted ? 0 : 0.72,
        transition: "opacity 160ms cubic-bezier(.4, 0, 1, 1)",
      }}
    >
      {ready ? (
        <>
          <span>Drag and fling the bird</span>
          <span className="hidden pointer-fine:inline"> · Space to toss · 1–4 collections</span>
        </>
      ) : (
        <span>Loading the pendant</span>
      )}
    </div>
  );
}

function StoneCount({ className = "" }: { className?: string }) {
  const gemCount = useToyStore((s) => s.gemCount);
  if (gemCount === 0) return null;
  return (
    <span
      className={`text-[11px] tracking-[0.14em] whitespace-nowrap uppercase tabular-nums ${className}`}
      style={{ opacity: 0.6 }}
    >
      {gemCount.toLocaleString("en-GB")} stones set
    </span>
  );
}

/** Rail buttons: an icon on phones; from 768 px the icon and what it does. */
const RAIL_BUTTON =
  "focus-ring relative grid h-11 w-11 shrink-0 place-items-center text-[11px] font-medium tracking-[0.12em] uppercase md:flex md:w-auto md:items-center md:justify-start md:gap-2 md:px-3.5";

function ResetButton({ t }: { t: Theme }) {
  const requestReset = useToyStore((s) => s.requestReset);
  const reducedMotion = useToyStore((s) => s.reducedMotion);
  const [spins, setSpins] = useState(0);
  return (
    <motion.button
      type="button"
      onClick={() => {
        clink.unlock();
        setSpins((n) => n + 1);
        requestReset();
      }}
      aria-label="Reset: bring the bird back to the centre"
      title="Bring the bird back to the centre"
      className={RAIL_BUTTON}
      style={{ color: t.fg, borderRadius: `${Math.min(t.radius, 20)}px` } as MotionStyle}
      initial={false}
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
      <span className="hidden opacity-80 md:inline">Reset</span>
    </motion.button>
  );
}

function MuteButton({ t }: { t: Theme }) {
  const muted = useToyStore((s) => s.muted);
  const toggleMuted = useToyStore((s) => s.toggleMuted);
  return (
    <button
      type="button"
      onClick={() => {
        clink.unlock();
        toggleMuted();
      }}
      aria-pressed={muted}
      aria-label={muted ? "Sound is off. Turn on the clink" : "Sound is on. Mute the clink"}
      title={muted ? "Turn on the clink" : "Mute the clink"}
      className={RAIL_BUTTON}
      style={{ color: t.fg, borderRadius: `${Math.min(t.radius, 20)}px` }}
    >
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      <span className="hidden opacity-80 md:inline">{muted ? "Sound off" : "Sound on"}</span>
    </button>
  );
}

/** A small chip in a collection's accent, cut to that collection's corner. */
function Swatch({ item, size }: { item: Theme; size: number }) {
  const r = item.radius === 0 ? 0 : item.radius >= 999 ? size : Math.max(1, item.radius / 4);
  return (
    <span
      aria-hidden
      className="inline-block shrink-0"
      style={{ width: size, height: size, background: item.accent, borderRadius: r }}
    />
  );
}

/**
 * The four collections. Phone: chips, the chosen one outlined (its name is in
 * the words at the bottom). From 768 px: every name, the chosen one filled.
 */
function Switcher({ t }: { t: Theme }) {
  const theme = useToyStore((s) => s.theme);
  const setTheme = useToyStore((s) => s.setTheme);
  const groupRef = useRef<HTMLDivElement>(null);

  const pick = (id: ThemeId) => {
    setTheme(id);
    clink.unlock();
    if (!useToyStore.getState().muted) clink.play(0.5);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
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
    groupRef.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label="Collection"
      onKeyDown={onKeyDown}
      className="flex flex-col gap-1"
    >
      {THEME_ORDER.map((id) => {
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
            className={`collection focus-ring relative inline-flex h-11 min-w-11 items-center justify-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase transition-colors md:justify-start md:px-3.5`}
            data-on={active || undefined}
            style={
              {
                borderRadius: `${Math.min(item.radius, 20)}px`,
                "--c": item.accent,
                color: t.fg,
              } as CSSProperties
            }
          >
            <span className={active ? "inline-flex md:hidden" : "inline-flex"}>
              <Swatch item={item} size={active ? 14 : 10} />
            </span>
            <span className="hidden md:inline" style={{ opacity: active ? 1 : 0.78 }}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
