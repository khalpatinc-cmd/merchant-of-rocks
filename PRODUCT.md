# PRODUCT: MERCHANT OF ROCKS  v2  6 December 2026

A fix pass in product-identity mode. Dodo Payments' look leads: the four collections, their colours, fonts,
radii, glass chrome and motion are unchanged. Added: the Khalpat studio layer (credit, take-home line, head tags,
share image, favicon, 404 and error states) and the studio's discipline (phone hint, contrast, focus, touch
targets, reduced motion, WebGL fallback, self-hosted fonts). v2 reworks the layout around the bird (layout C, the
rail, picked by Sidd from three rendered options) after a walk as two people.

Evidence: own use only. A walk of the live app and of the branch's production build on the same phone profile,
screenshots in `audit/journey-before/` (live) and `audit/journey-after/` (branch), scripts in `audit/scripts/`. The
v2 walk is in `audit/flow-walk/` and the three layout options in `audit/layout-options/`. No interviews and no
analytics.

Live: https://merchant-of-rocks.khalpatinc.workers.dev (Cloudflare Workers). Not listed on khalpatinc.com.

Phone profile: Playwright Chromium, iPhone 15 descriptor at 390 × 844, CPU 4× slower, slow 4G (150 ms, 1.6 Mbps
down, 750 kbps up). The same profile LOOM OS and HCTFE were measured on. WebGL in this container is SwiftShader,
a software renderer, so frame rate and frame times here say nothing about a phone's GPU.

## This exists so

someone reviewing Sidd's work, most likely from Dodo Payments, can open one link on their phone, see what it is and
who made it, and drag the bird within a few seconds.

## The walk before (live, 6 December 2026)

| Step | What happened | Shot |
|---|---|---|
| Open the link | A white page until 5.8 s (first contentful paint 5,792 ms, one run). The route rendered nothing on the server and the shell was white. | `02-phone-5s` |
| First screen | "DODO PAYMENTS · PULSES" under the title, nothing saying who made it. The tab read "Merchant of Rocks — Dodo Payments". It reads as Dodo's own product. | `03-phone-loaded` |
| Find out what to do | No hint under 768 px. The bird's body ran off the right edge at 390. | `03-phone-loaded` |
| Keyboard | Tab reached the controls, but no focus ring showed. | `08-desktop-focus` |
| No WebGL | "Error creating WebGL context" thrown; an empty gradient with controls that did nothing. | `12-phone-no-webgl` |
| `/nope` | Status 404, but Lovable's white template in system type. The server error page was the same template. | `10-phone-404`, `13-phone-server-error-page` |
| Share and tab | `og:image` relative (`/og.png`, 329 KB), title in DejaVu Sans; favicon was Lovable's heart logo. | `14-og-share-image`, `15-favicon.png` |

## The walk as two people (v2, the branch before the layout rework)

Two people, walked with `audit/scripts/flow-walk.cjs`: a stranger opening the link on a phone from Sidd's portfolio
(phone profile above), and a Dodo Payments design lead opening the take-home link on a laptop (1440 × 900, nothing
slowed). Shots: `audit/flow-walk/before-*`.

| Who | Where they slowed down |
|---|---|
| Stranger, phone | For the first 5 to 7 s the middle was empty and nothing said the bird was loading; "Drag and fling the bird" showed before there was a bird |
| Stranger, phone | The collections read 1 2 3 4; only the line under the title named the current one |
| Stranger, phone | Reset was a lone icon between the hint and the switcher, on a row with the credit; nothing said what it reset |
| Stranger, phone | Mute sat top right, away from the other controls |
| Stranger, phone | "Dodo Payments" twice in three lines; the chain crossed the title while flinging |
| Stranger, phone | The credit read like a leftover label; nothing said it led to more work |
| Design lead, laptop | The cursor stayed an arrow over the bird |
| Design lead, laptop | The instructions were 11 px text in the bottom-left corner, away from the bird |
| Design lead, laptop | The chrome sat in five places; "themes", "Colour theme" and "collections" named one thing |

Kept, because it worked: the dark first frame at about 0.6 s, the grab answering at once with the clink, the 700 ms
re-light, the keys.

Three layouts were rendered for real at 390 and 1440 in Pulses and Terminal (`audit/layout-options/`): A, one glass
card under the bird; B, title at the top and one control bar at the bottom; C, a rail of controls down the left
edge. Sidd picked C.

## Acceptance tests and results

Run on the branch `studio-pass-2026-12-06`, production build (`npm run build`) served by Wrangler's local Workers
runtime (`npx wrangler dev --config .output/server/wrangler.json`), 6 December 2026. The live address still runs
the old build until this is deployed; see "Open questions". Results file: `audit/journey-after/results.json`.

| # | Test | Result | Number or shot |
|---|---|---|---|
| T0 | No console errors on first visit | Pass | none |
| T1 | First paint under 2.5 s on the throttled phone, never white | Pass | FCP 648 and 596 ms on the last two runs (live: 5,792 ms). The pixel at 1 s is `rgb(19,21,18)`. `T1a-phone-1s` |
| T2 | At 390 × 844: hint before the first drag, gone after; the drag swings the bird; `scrollWidth` 390 | Pass | `T2a`, `T2b`, `T2c` |
| T3 | The take-home line shows at 390 and 1440 in Sidd's words | Pass | "A design-engineer take-home for Dodo Payments, 2026. Not an official Dodo product." `T6-phone-credit-and-status`, `T3b-desktop-1440` |
| T4 | The whole bird is on screen at 390 | Pass | At rest: 0 bright pixels at the side edges. `T4-phone-bird-fits` |
| T4b | WebGL disabled (`--disable-webgl`): still and line, nothing throws | Pass | 0 page errors. `T4b-phone-no-webgl` |
| T4c | WebGL context lost: still, line and Reload; the rail goes | Pass | forced with `WEBGL_lose_context`. `T4c-phone-context-lost` |
| T5a | `/nope` returns 404 with the toy's 404 page and the credit | Pass | status 404. `T5a-phone-404`, `T5d-desktop-404` |
| T5b | A forced error shows the error state in the collection's look, with the credit | Pass | the 3D chunk's download blocked. `T5b-phone-forced-error`; the server's own page: `T5e-phone-server-error-page` |
| T5c | Reload recovers once the network does | Pass | canvas back after Reload |
| T6 | Credit: "Made by Khalpat Inc." with the wordmark in Khalpat DotMatrix 13.64 px, links to khalpatinc.com, on screen at 390 and 1440 | Pass | hit area 210 × 44 |
| T6b | `og:image` absolute, served as an image, under 300 KB; canonical and theme-color set | Pass here | `og.jpg`, 96,287 B, `image/jpeg`. The absolute URL only answers once the branch is deployed. `14-og-share-image` |
| T7 | Contrast 4.5:1 or more in all four collections, desktop | Pass | lowest per item: take-home line 8.12, collection name 8.18, hint 8.27, stone count 5.95, "Made by" 8.29, wordmark 15.88, unchosen names in the rail 8.69, Reset 9.30. The live build's faded hint was 2.66 to 2.95; it now fades out completely |
| T7b | Same at 390: hint, credit, take-home line, collection name | Pass | lowest: hint 8.24, "Made by" 8.27, wordmark 15.80, take-home line 8.27, collection name 8.27 |
| T8 | Keyboard: the collections, Reset, Mute, then the credit, focus visible on each | Pass | 4 stops in that order; 2 px solid in the collection's accent, 3 px offset. `T8-desktop-focus-switcher` |
| T9 | D and R only with `?debug` | Pass | D without `?debug`: no overlay; with it: overlay |
| T10 | Reduced motion: no idle sway; the drag still works | Pass | 0.29% of pixels change over 2 s idle (sparkle only), against 5.38% with motion allowed; a drag changes 9.6% |
| T11 | Fonts self-hosted | Pass | 0 requests to Google Fonts |
| T12 | Touch targets 44 px or more at 390 | Pass | every collection, Reset and Mute drawn 44 × 44; credit 210 × 44 |
| T13 | Taps (info) | Unmeasured on a GPU | Event Timing on a collection tap: input delay 78 ms on pointerdown, 47 ms on click; the first hover event waited 413 ms behind a render. Longest task 1,271 ms. All on software WebGL, where every frame is a long task. |
| T14 | Bytes on first load (info) | | 1,087 kB in 10 requests. The 3D chunk (322 kB) arrives at about 5.5 s, after the page has painted. |
| T15 | "Loading the pendant" until the stones are set, then the drag hint, never both | Pass | loading line from 177 ms, drag hint from 8,319 ms on the throttled phone |
| T16 | Collections named: at 1440 the rail shows all four names; no control is a bare number | Pass | Pulses, Terminal, Bumblebee, Bubblegum |
| T17 | At 390, over 6 s of idle sway (40 frames), no bird or chain pixels behind the words, the rail or the credit | Pass | 0, 0 and 0 bright pixels |
| T18 | Cursor over the bird: grab, grabbing while held, normal away from it | Pass | 1440 × 900 |

Also shot, for the slop audit: 360 × 640, 820 × 1180 and 1024 × 768 (no sideways scroll at any of them), all four
collections at 390 and 1440, every state. `W-*` in `audit/journey-after/`.

Not checked: frame rate and the stones on a real phone; Safari and WebKit (only Chromium is installed here);
Firefox; a screen reader beyond the labels in the code; the deployed build.

## States after the pass

| State | What the person sees |
|---|---|
| First paint | The collection's ground, its name, the title, take-home line, the rail and the credit, before any 3D code arrives |
| Loading the bird | "Loading the pendant" where the hint will be. The 3D code arrives at about 5.5 s on the throttled profile and the stones are set by about 8.3 s; then the hint takes its place |
| Before the first drag | "Drag and fling the bird", centred under the bird; a mouse user also gets "Space to toss · 1–4 collections" |
| After the first drag | The hint fades out (160 ms) at every width |
| Layout, phone | A glass rail halfway down the left edge: four chips in each collection's accent and corner shape (the chosen one outlined), then Reset and Mute. At the bottom: the collection's name, the title, the take-home line, "Made by Khalpat Inc. ↗". The top is empty, so the chain never meets text; the bird hangs in the middle |
| Layout, 768 px and up | The name, title and take-home line top left; the rail spells out every name, "Reset" and "Sound on"/"Sound off"; the stone count and credit bottom left; the hint under the bird |
| Hovering the bird | A grab cursor; grabbing while held |
| Sound | Unchanged: the first grab unlocks and plays the clink; M or the button mutes, remembered |
| Reduced motion | No idle sway, no spin on release, toss or reset; the reset icon doesn't spin. Drag and fling still work |
| No WebGL | The still render and "This toy needs WebGL, which this browser has turned off, so here is a still. To drag the bird, turn on hardware acceleration or open it in another browser." The rail and hint are hidden; the words and credit stay |
| WebGL lost | The still, "The graphics stopped responding. Reload to bring the pendant back." and Reload |
| Error | "The page didn't finish loading." "Part of it failed to load. Reload to try again." and Reload. No stack trace |
| 404 | "This page doesn't exist." "Merchant of Rocks is one page. The pendant is on the start page." and Open the pendant |
| Server error | The same error state as plain HTML, in the Pulses look, with the same credit |
| Debug | D (stats) and R (regions) only with `?debug` |

## Decision log

| Date | Decision | Reason |
|---|---|---|
| 6 Dec 2026 | Product-identity mode; nothing of the house look painted on | The brief: this is an assignment for Dodo Payments |
| 6 Dec 2026 | Take-home line: "A design-engineer take-home for Dodo Payments, 2026. Not an official Dodo product." | Sidd's words |
| 6 Dec 2026 | Title: "Merchant of Rocks · a Dodo Payments take-home by Khalpat Inc." | Sidd's words |
| 6 Dec 2026 | D and R only with `?debug` | Sidd |
| 6 Dec 2026 | On tall, narrow screens the camera pulls back and moves left; desktop unchanged | Sidd approved. The bird ran off the edge at 390. The move left keeps the chain clear of the take-home line |
| 6 Dec 2026 | Favicon and touch icon cut from the bird in Sidd's og render, on the dark ground | Sidd. Replaces Lovable's heart |
| 6 Dec 2026 | No stone count in the share text | Sidd. It claimed 2,400; the app sets 2,156 at desktop and 1,200 on a phone |
| 6 Dec 2026 | Share image keeps Sidd's render; the text is reset in Hanken Grotesk with the take-home line and "KHALPAT INC." in DotMatrix; JPEG | The old text was in DejaVu Sans, a fallback face. JPEG brings it from 329 KB to 96 KB |
| 6 Dec 2026 | Inter stays, self-hosted | It is Bubblegum's lead face, not a fallback |
| 6 Dec 2026 | The chrome renders on the server; the 3D scene is its own chunk | First paint went from 5.8 s to about 0.6 s on the throttled phone |
| 6 Dec 2026 | Error action is a full Reload | A failed chunk download stays failed inside the page; a soft retry showed the error again |
| 6 Dec 2026 | Hint breakpoint at 1280 px | Between 768 and about 1150 px the bottom-left hint ran under the switcher. Superseded by layout C |
| 6 Dec 2026 | Layout C: a rail down the left edge, words on their own, the bird with the rest | Sidd picked it from three rendered options (card, bars, rail) |
| 6 Dec 2026 | On phones the words go to the bottom; the camera's shift to the right is removed | The top is empty, so the chain never meets text and the bird can hang in the middle. The pull-back on tall screens stays |
| 6 Dec 2026 | "Made by Khalpat Inc. ↗", linking to khalpatinc.com, on every screen | Who made it and where to see more, in one link. Shown in the renders Sidd picked from; he gave no other words |
| 6 Dec 2026 | "Dodo Payments · Pulses" under the title goes; the collection's name sits above the title | The take-home line already names Dodo |
| 6 Dec 2026 | "Collections" everywhere | The hint said "themes", the switcher "Colour theme" |
| 6 Dec 2026 | "Loading the pendant" until the stones are set | The stranger saw an empty stage and a drag hint with no bird for 5 to 7 s |
| 6 Dec 2026 | Reset in the rail with the other controls, labelled from 768 px | It floated alone between the hint and the switcher |
| 6 Dec 2026 | Grab cursor over the bird | Nothing told a mouse user the bird could be grabbed |

## Open questions

- Deploying. Nothing in the repo or on GitHub deploys automatically: no Workers Builds check runs, no GitHub
  Actions, no deploy config committed. The steps are in the pull request. Sidd checks the Cloudflare dashboard
  (Workers & Pages, merchant-of-rocks, Settings, Build) to confirm whether a Git connection exists.
- On a phone the rail sits halfway up the left edge, a stretch for a right thumb (one of the trade-offs shown with
  the options). While you fling, the bird can pass behind the rail's glass; at rest and in idle sway it never does
  (T17).
- On a phone the chips carry no names; the chosen collection's name sits above the title at the bottom of the screen.
- The still in the fallback is Sidd's og render, so it shows the original gold and silver rather than the current
  collection.

## Next

1. Deploy, then run `audit/scripts/acceptance.cjs` against the live address and check the share card in a real
   preview (the `og:image` URL only answers after deploy).
2. Check frame rate on a mid-range phone with `?debug` and D; if it drops, lower `pave.countMobile` in
   `src/lib/config.ts`.
3. Test in Safari on an iPhone: the hint, the rail's 44 px targets, the drag and the safe area at the bottom.
