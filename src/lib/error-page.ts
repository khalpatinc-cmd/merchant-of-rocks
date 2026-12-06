import { SITE } from "./site";

/**
 * The server's own error page, for when rendering fails before React can
 * draw the error state. Same look as the in-app states, in the Pulses
 * collection (the first one): its ground, Hanken Grotesk, lime accent and
 * 8 px radius, with the studio credit. No stack trace, ever.
 */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>The page didn't finish loading · Merchant of Rocks</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="${SITE.ground}" />
    <link rel="icon" href="/favicon.ico" />
    <style>
      @font-face { font-family: "Hanken Grotesk"; font-weight: 400 600; font-display: swap; src: url("/fonts/hanken-grotesk-latin-var.woff2") format("woff2"); }
      @font-face { font-family: "Khalpat DotMatrix"; font-display: block; src: url("/fonts/khalpat-dotmatrix.woff2") format("woff2"); }
      * { box-sizing: border-box; }
      html, body { margin: 0; min-height: 100%; background: ${SITE.ground}; color: #f3f6ee; color-scheme: dark; }
      body {
        font: 15px/1.5 "Hanken Grotesk", sans-serif;
        -webkit-font-smoothing: antialiased;
        background: radial-gradient(120% 90% at 50% 18%, #171a15 0%, #08090a 72%);
        min-height: 100dvh; display: flex; flex-direction: column; padding: 20px;
      }
      a, button { color: inherit; font: inherit; }
      a:focus, button:focus { outline: none; }
      a:focus-visible, button:focus-visible { outline: 2px solid #c6fe1e; outline-offset: 3px; }
      .name { align-self: flex-start; font-size: 15px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; text-decoration: none; }
      main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 48px 0; }
      .label { font-size: 11px; letter-spacing: .22em; text-transform: uppercase; opacity: .7; margin: 0; }
      h1 { font-size: 28px; line-height: 1.15; font-weight: 600; margin: 12px 0 0; max-width: 22ch; }
      p.body { margin: 12px 0 0; max-width: 46ch; opacity: .78; }
      .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
      .btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; font-size: 12px; font-weight: 500; letter-spacing: .12em; text-transform: uppercase; text-decoration: none; border-radius: 8px; cursor: pointer; border: 1px solid transparent; }
      .btn:active { transform: scale(.97); }
      .primary { background: #c6fe1e; color: #0b0b0d; }
      footer { display: flex; justify-content: flex-start; }
      .credit { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 8px; margin-left: -8px; text-decoration: none; white-space: nowrap; }
      .credit .by { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; opacity: .72; }
      .credit .mark { font-family: "Khalpat DotMatrix", ui-monospace, monospace; font-synthesis: none; letter-spacing: 0; font-size: 13.64px; line-height: 1; }
      .credit svg { opacity: .72; }
      @media (min-width: 640px) { body { padding: 28px 32px; } .name { font-size: 17px; } h1 { font-size: 36px; } }
    </style>
  </head>
  <body>
    <a class="name" href="/">Merchant of Rocks</a>
    <main>
      <p class="label">Error</p>
      <h1>The page didn't finish loading.</h1>
      <p class="body">Part of it failed to load. Reload to try again.</p>
      <div class="actions">
        <button class="btn primary" type="button" onclick="location.reload()">Reload</button>
      </div>
    </main>
    <footer><a class="credit" href="${SITE.credit.href}"><span class="by">Made by</span><span class="mark">${SITE.credit.label}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></a></footer>
  </body>
</html>`;
}
