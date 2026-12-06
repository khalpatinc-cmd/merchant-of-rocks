import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { UI } from "@/components/UI";
import { useToyStore } from "@/lib/store";
import { THEMES } from "@/lib/themes";

// The whole 3D scene (three.js, R3F, postprocessing) is its own chunk, fetched
// after the page has painted. The server renders the chrome only: title, the
// take-home line, the hint and the credit show before any WebGL code arrives.
const Experience = lazy(() =>
  import("@/components/Experience").then((m) => ({ default: m.Experience })),
);

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const theme = useToyStore((s) => s.theme);
  const t = THEMES[theme];

  return (
    <main
      className="fixed inset-0 overflow-hidden"
      style={{
        background: `radial-gradient(120% 90% at 50% 18%, ${t.bg[0]} 0%, ${t.bg[1]} 72%)`,
        transition: "background 700ms ease",
        touchAction: "none",
      }}
    >
      <Stage />
      <UI />
    </main>
  );
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Mounts the canvas on the client, or the still render when WebGL can't run. */
function Stage() {
  const gl = useToyStore((s) => s.gl);
  const setGl = useToyStore((s) => s.setGl);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!hasWebGL()) setGl("unavailable");
    setMounted(true);
  }, [setGl]);

  if (gl === "unavailable" || gl === "lost") return <StillFallback kind={gl} />;
  if (!mounted) return null;
  return (
    <WebGLBoundary onWebGLError={() => setGl("unavailable")}>
      <Suspense fallback={null}>
        <Experience />
      </Suspense>
    </WebGLBoundary>
  );
}

/**
 * Catches a renderer that fails to start (the context can't be created) and
 * hands it to the still. Any other error goes on to the route's error state.
 */
class WebGLBoundary extends Component<
  { children: ReactNode; onWebGLError: () => void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError(error: unknown) {
    if (error instanceof Error && /webgl/i.test(error.message)) return { failed: true };
    throw error;
  }
  override componentDidCatch(error: unknown) {
    if (error instanceof Error && /webgl/i.test(error.message)) this.props.onWebGLError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function StillFallback({ kind }: { kind: "unavailable" | "lost" }) {
  const theme = useToyStore((s) => s.theme);
  const t = THEMES[theme];
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pt-10 pb-56 text-center md:pt-36 md:pb-20">
      <img
        src="/still-pendant.webp"
        width={471}
        height={575}
        alt="A still render of the pavé-set dodo pendant."
        className="h-auto max-h-[42dvh] w-auto max-w-full object-contain md:max-h-[48dvh]"
      />
      <p
        className="mt-6 max-w-[36ch] text-[13px] leading-[1.5] text-pretty"
        style={{ color: t.fg, fontFamily: t.font, opacity: 0.8 }}
      >
        {kind === "unavailable"
          ? "This toy needs WebGL, which this browser has turned off, so here is a still. To drag the bird, turn on hardware acceleration or open it in another browser."
          : "The graphics stopped responding. Reload to bring the pendant back."}
      </p>
      {kind === "lost" && (
        <button
          type="button"
          onClick={() => location.reload()}
          className="focus-ring mt-5 inline-flex min-h-11 items-center px-5 text-[12px] font-medium tracking-[0.12em] uppercase active:scale-[0.97]"
          style={{
            background: t.accent,
            color: "#0b0b0d",
            fontFamily: t.font,
            borderRadius: `${Math.min(t.radius, 24)}px`,
            ["--mor-accent" as string]: t.accent,
          }}
        >
          Reload
        </button>
      )}
    </div>
  );
}
