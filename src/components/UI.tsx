import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, type MotionStyle } from "motion/react";
import { ArrowUpRight, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { hydrateMuted, useToyStore } from "@/lib/store";
import { THEMES, THEME_ORDER, type Theme, type ThemeId } from "@/lib/themes";
import { useDevStats } from "@/lib/devStats";
import { clink } from "@/lib/audio";
import { SITE } from "@/lib/site";

/**
 * Review-only: three layouts of the chrome, picked with ?layout=a|b|c.
 * Whichever Sidd picks stays; the other two are deleted before merge.
 */
type Layout = "a" | "b" | "c";

export function UI() {
  const theme = useToyStore((s) => s.theme);
  const debugMode = useToyStore((s) => s.debugMode);
  const regionDebug = useToyStore((s) => s.regionDebug);
  const gemCount = useToyStore((s) => s.gemCount);
  const stats = useDevStats();
  const [layout, setLayout] = useState<Layout>("a");
  const t = THEMES[theme];

  useEffect(() => {
    hydrateMuted();
    const params = new URLSearchParams(window.location.search);
    const store = useToyStore.getState();
    store.setDebugAllowed(params.has("debug"));
    const l = params.get("layout");
    if (l === "a" || l === "b" || l === "c") setLayout(l);
    // A and C leave the top of a phone clear, so the bird can hang in the middle.
    store.setShiftBird(!(l === "a" || l === "c" || l === null));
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
      {layout === "a" && <LayoutCard t={t} />}
      {layout === "b" && <LayoutBars t={t} />}
      {layout === "c" && <LayoutRail t={t} />}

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

/* ------------------------------------------------------------------ */
/* Layout A: one glass card holds the whole story, under the bird.     */
/* ------------------------------------------------------------------ */

function LayoutCard({ t }: { t: Theme }) {
  const toyLive = useToyLive();
  return (
    <div className="absolute inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-3 md:inset-x-auto md:bottom-8 md:left-8 md:items-start">
      <Hint className="text-center md:fixed md:inset-x-0 md:bottom-[18rem]" />
      <section
        aria-label="About this toy"
        className="pointer-events-auto w-full p-4 md:w-[468px] md:p-5"
        style={glass(t, 24)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Title t={t} />
            <TakeHome className="mt-1.5 max-w-[34ch]" />
          </div>
          {toyLive && (
            <div className="-mt-1 -mr-1 flex shrink-0 gap-1">
              <ResetButton t={t} bare />
              <MuteButton t={t} bare />
            </div>
          )}
        </div>
        {toyLive && (
          <>
            <Switcher t={t} mode="compact" className="mt-4 md:hidden" />
            <Switcher t={t} mode="names" className="mt-4 hidden md:flex" />
          </>
        )}
        <div
          className="mt-3 flex items-center justify-between gap-3 border-t pt-1"
          style={{ borderColor: `${t.fg}1a` }}
        >
          <StoneCount className="hidden md:inline" />
          <CreditLine t={t} className="-mx-2 md:ml-auto" />
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout B: title top left, one control bar at the bottom.            */
/* ------------------------------------------------------------------ */

function LayoutBars({ t }: { t: Theme }) {
  const toyLive = useToyLive();
  return (
    <>
      <header className="absolute left-5 top-5 sm:left-8 sm:top-7">
        {/* On phones the title wraps to two lines, so the column stays left of the chain. */}
        <Title t={t} className="max-w-[9.5em] md:max-w-none" />
        <TakeHome className="mt-2 max-w-[168px] md:max-w-[34ch]" />
      </header>
      {toyLive && (
        <>
          <Hint className="absolute inset-x-0 bottom-[calc(7.75rem+env(safe-area-inset-bottom))] text-center md:bottom-[6.5rem]" />
          <div
            className="pointer-events-auto absolute bottom-[calc(3.25rem+env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center gap-1 p-1 md:bottom-8"
            style={glass(t)}
          >
            <ResetButton t={t} bare />
            <Divider t={t} />
            <Switcher t={t} mode="compact" bare className="md:hidden" />
            <Switcher t={t} mode="names" bare className="hidden md:flex" />
            <Divider t={t} />
            <MuteButton t={t} bare />
          </div>
        </>
      )}
      <div className="absolute inset-x-0 bottom-[env(safe-area-inset-bottom)] flex justify-center md:inset-x-auto md:right-6 md:bottom-6 md:flex-col md:items-end">
        <StoneCount className="hidden md:block md:px-2" />
        <CreditLine t={t} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Layout C: a column down the left edge; the bird has the rest.        */
/* ------------------------------------------------------------------ */

function LayoutRail({ t }: { t: Theme }) {
  const toyLive = useToyLive();
  return (
    <>
      {toyLive && (
        <div
          className="pointer-events-auto absolute left-3 top-1/2 flex -translate-y-1/2 flex-col items-stretch gap-1 p-1 md:left-8"
          style={glass(t)}
        >
          <Switcher t={t} mode="swatches" bare vertical className="md:hidden" />
          <Switcher t={t} mode="names" bare vertical className="hidden md:flex" />
          <Divider t={t} horizontal />
          <span className="contents md:hidden">
            <ResetButton t={t} bare />
            <MuteButton t={t} bare />
          </span>
          <span className="hidden md:contents">
            <ResetButton t={t} bare labelled />
            <MuteButton t={t} bare labelled />
          </span>
        </div>
      )}
      <Hint className="absolute inset-x-0 bottom-[calc(10.5rem+env(safe-area-inset-bottom))] text-center md:bottom-10" />
      <footer className="absolute inset-x-5 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] md:inset-x-auto md:left-8 md:top-7 md:bottom-auto">
        <p className="text-[11px] tracking-[0.22em] uppercase opacity-70">
          <span aria-hidden>{t.label}</span>
          <span className="sr-only">Collection: {t.label}</span>
        </p>
        <Title t={t} className="mt-1" />
        <TakeHome className="mt-1.5 max-w-[34ch]" />
        <CreditLine t={t} className="-ml-2 md:hidden" />
      </footer>
      <div className="absolute bottom-6 left-6 hidden flex-col items-start md:flex">
        <StoneCount className="px-2" />
        <CreditLine t={t} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                                */
/* ------------------------------------------------------------------ */

function useToyLive() {
  const gl = useToyStore((s) => s.gl);
  return gl !== "unavailable" && gl !== "lost";
}

function glass(t: Theme, maxRadius = 24): CSSProperties {
  return {
    color: t.fg,
    fontFamily: t.font,
    borderRadius: `${Math.min(t.radius, maxRadius)}px`,
    background: t.surface,
    border: `1px solid ${t.fg}1f`,
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    transition: "background 700ms ease, color 700ms ease, border-radius 700ms ease",
  };
}

function Title({ t, className = "" }: { t: Theme; className?: string }) {
  return (
    <h1
      className={`text-[15px] leading-[1.25] font-semibold tracking-[0.16em] uppercase sm:text-[17px] ${className}`}
      style={{ fontFamily: t.font }}
    >
      Merchant of Rocks
    </h1>
  );
}

function TakeHome({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[12px] leading-[1.45] text-pretty ${className}`} style={{ opacity: 0.72 }}>
      {SITE.status}
    </p>
  );
}

function Divider({ t, horizontal = false }: { t: Theme; horizontal?: boolean }) {
  return (
    <span
      aria-hidden
      className={horizontal ? "mx-2 my-0.5 h-px" : "my-2 w-px self-stretch"}
      style={{ background: `${t.fg}26` }}
    />
  );
}

/**
 * Before the bird has loaded: says so. Then: how to play, until the first drag.
 * Keys are only mentioned to a mouse user.
 */
function Hint({ className = "" }: { className?: string }) {
  const gemCount = useToyStore((s) => s.gemCount);
  const hasInteracted = useToyStore((s) => s.hasInteracted);
  const toyLive = useToyLive();
  if (!toyLive) return null;
  const ready = gemCount > 0;
  return (
    <div
      aria-live="polite"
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
  if (gemCount === 0) return <span className={className} />;
  return (
    <span className={`text-[11px] tracking-[0.14em] whitespace-nowrap uppercase tabular-nums opacity-60 ${className}`}>
      {gemCount.toLocaleString("en-GB")} stones set
    </span>
  );
}

/** "Made by Khalpat Inc." with the studio wordmark in DotMatrix; leads to more work. */
function CreditLine({ t, className = "" }: { t: Theme; className?: string }) {
  return (
    <a
      href={SITE.credit.href}
      className={`credit-link focus-ring pointer-events-auto inline-flex min-h-11 items-center gap-2 px-2 whitespace-nowrap ${className}`}
      style={{ color: t.fg }}
    >
      <span className="text-[11px] tracking-[0.14em] uppercase opacity-60">Made by</span>
      <span className="font-dotmatrix opacity-90" style={{ fontSize: "13.64px", lineHeight: 1 }}>
        {SITE.credit.label}
      </span>
      <ArrowUpRight size={14} aria-hidden className="opacity-70" />
    </a>
  );
}

function iconButtonStyle(t: Theme, bare: boolean): CSSProperties {
  return bare
    ? { color: t.fg, borderRadius: `${Math.min(t.radius, 20)}px` }
    : { ...glass(t), opacity: 0.9 };
}

function ResetButton({ t, bare = false, labelled = false }: { t: Theme; bare?: boolean; labelled?: boolean }) {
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
      title="Reset"
      className={`focus-ring relative h-11 shrink-0 items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase ${labelled ? "flex px-3.5" : "grid w-11 place-items-center"}`}
      style={iconButtonStyle(t, bare) as MotionStyle}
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
      {labelled && <span className="opacity-80">Reset</span>}
    </motion.button>
  );
}

function MuteButton({ t, bare = false, labelled = false }: { t: Theme; bare?: boolean; labelled?: boolean }) {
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
      title={muted ? "Sound off" : "Sound on"}
      className={`focus-ring relative h-11 shrink-0 items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase ${labelled ? "flex px-3.5" : "grid w-11 place-items-center"}`}
      style={iconButtonStyle(t, bare)}
    >
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      {labelled && <span className="opacity-80">{muted ? "Sound off" : "Sound on"}</span>}
    </button>
  );
}

/** A small chip in a collection's accent, cut to that collection's corner. */
function Swatch({ item, size = 10 }: { item: Theme; size?: number }) {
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
 * The four collections. "names": every name. "compact": the chosen one by
 * name, the others as swatches. "swatches": swatches only.
 */
function Switcher({
  t,
  mode,
  bare = false,
  vertical = false,
  className = "",
}: {
  t: Theme;
  mode: "names" | "compact" | "swatches";
  bare?: boolean;
  vertical?: boolean;
  className?: string;
}) {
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
      className={`${vertical ? "flex-col" : ""} flex gap-1 ${bare ? "" : "p-1"} ${className}`}
      style={bare ? undefined : { ...glass(t), backdropFilter: "none", background: `${t.fg}0a` }}
    >
      {THEME_ORDER.map((id) => {
        const item = THEMES[id];
        const active = id === theme;
        const showName = mode === "names" || (mode === "compact" && active);
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={item.label}
            tabIndex={active ? 0 : -1}
            onClick={() => pick(id)}
            className={`focus-ring relative inline-flex h-11 min-w-11 items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase transition-colors ${
              showName ? "px-3.5" : "justify-center px-0"
            } ${vertical && showName ? "justify-start" : "justify-center"}`}
            style={{
              borderRadius: `${Math.min(item.radius, 20)}px`,
              background: active ? (showName ? item.accent : `${item.accent}2e`) : "transparent",
              boxShadow: active && !showName ? `inset 0 0 0 1px ${item.accent}` : undefined,
              color: active ? "#0b0b0d" : t.fg,
            }}
          >
            {(!active || !showName) && <Swatch item={item} size={active ? 14 : 10} />}
            {showName && <span style={{ opacity: active ? 1 : 0.78 }}>{item.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

