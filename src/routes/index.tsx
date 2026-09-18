import { createFileRoute } from "@tanstack/react-router";
import { Experience } from "@/components/Experience";
import { UI } from "@/components/UI";
import { useToyStore } from "@/lib/store";
import { THEMES } from "@/lib/themes";

export const Route = createFileRoute("/")({
  // The whole toy is WebGL + pointer input: never render it on the server.
  ssr: false,
  head: () => ({
    meta: [
      { title: "Merchant of Rocks — Dodo Payments" },
      {
        name: "description",
        content:
          "An interactive diamond-pavé dodo pendant you can drag, fling and re-theme. Built with React Three Fiber for Dodo Payments.",
      },
      { property: "og:title", content: "Merchant of Rocks — Dodo Payments" },
      {
        property: "og:description",
        content:
          "Drag, fling and spin a pavé-set dodo pendant on a Cuban chain. Four jewellery themes, 2,400 procedurally set stones.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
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
      <Experience />
      <UI />
    </main>
  );
}
