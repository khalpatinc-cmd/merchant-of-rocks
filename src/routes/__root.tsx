import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { StateButton, StateLink, StateScreen } from "@/components/StateScreen";
import { SITE } from "@/lib/site";

function NotFoundComponent() {
  return (
    <StateScreen
      label="404 · Not found"
      title="This page doesn't exist."
      body="Merchant of Rocks is one page. The pendant is on the start page."
    >
      <StateButton href="/">Open the pendant</StateButton>
    </StateScreen>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    // Logged for whoever opens the console; never shown on screen.
    console.error(error);
  }, [error]);

  return (
    <StateScreen
      label="Error"
      title="The page didn't finish loading."
      body="Part of it failed to load. Try again, or reload from the start."
    >
      <StateButton
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </StateButton>
      <StateLink href="/">Reload from the start</StateLink>
    </StateScreen>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE.title },
      { name: "description", content: SITE.description },
      { name: "author", content: "Shardul Chauhan" },
      { name: "theme-color", content: SITE.ground },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE.url}/` },
      { property: "og:title", content: SITE.title },
      { property: "og:description", content: SITE.description },
      { property: "og:image", content: `${SITE.url}/og.jpg` },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "The pavé-set dodo pendant beside the words Merchant of Rocks and Khalpat Inc.",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE.title },
      { name: "twitter:description", content: SITE.description },
      { name: "twitter:image", content: `${SITE.url}/og.jpg` },
    ],
    links: [
      { rel: "canonical", href: `${SITE.url}/` },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      // Start the GLB download with the document instead of waiting for hydration.
      {
        rel: "preload",
        href: "/models/dodo.glb",
        as: "fetch",
        crossOrigin: "anonymous",
      },
      // The first screen's faces: Pulses' Hanken Grotesk and the credit's DotMatrix.
      {
        rel: "preload",
        href: "/fonts/hanken-grotesk-latin-var.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/khalpat-dotmatrix.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
