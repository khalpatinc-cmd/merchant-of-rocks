# PRODUCT: MERCHANT OF ROCKS  v1  6 December 2026

A fix pass in product-identity mode. Dodo Payments' look leads: the four collections, their colours, fonts,
radii, glass chrome and motion are unchanged. Added: the Khalpat studio layer (credit, take-home line, head tags,
share image, favicon, 404 and error states) and the studio's discipline (phone hint, contrast, focus, touch
targets, reduced motion, WebGL fallback, self-hosted fonts).

Evidence: own use only. A walk of the live app and of the branch's production build on the same phone profile,
screenshots in `audit/journey-before/` (live) and `audit/journey-after/` (branch), scripts in `audit/scripts/`. No
interviews and no analytics.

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

## Acceptance tests and results

Run on the branch `studio-pass-2026-12-06`, production build (`npm run build`) served by Wrangler's local Workers
runtime (`npx wrangler dev --config .output/server/wrangler.json`), 6 December 2026. The live address still runs
the old build until this is deployed; see "Open questions". Results file: `audit/journey-after/results.json`.

| # | Test | Result | Number or shot |
|---|---|---|---|
| T0 | No console errors on first visit | Pass | none |
| T1 | First paint under 2.5 s on the throttled phone, never white | Pass | FCP 628, 644 and 652 ms on the last three runs (live: 5,792 ms). The pixel at 1 s is `rgb(19,21,18)`. `T1a-phone-1s` |
| T2 | At 390 × 844: hint before the first drag, gone after; the drag swings the bird; `scrollWidth` 390 | Pass | `T2a`, `T2b`, `T2c` |
| T3 | The take-home line shows at 390 and 1440 in Sidd's words | Pass | "A design-engineer take-home for Dodo Payments, 2026. Not an official Dodo product." `T6-phone-credit-and-status`, `T3b-desktop-1440` |
| T4 | The whole bird is on screen at 390 | Pass | At rest: 0 bright pixels at the side edges. Over 150 frames of idle sway: the bird stays between x 113 and 378. `T4-phone-bird-fits` |
| T4b | WebGL disabled (`--disable-webgl`): still and line, nothing throws | Pass | 0 page errors. `T4b-phone-no-webgl` |
| T4c | WebGL context lost: still, line and Reload | Pass | forced with `WEBGL_lose_context`. `T4c-phone-context-lost` |
| T5a | `/nope` returns 404 with the toy's 404 page and the credit | Pass | status 404. `T5a-phone-404`, `T5d-desktop-404` |
| T5b | A forced error shows the error state in the collection's look, with the credit | Pass | the 3D chunk's download blocked. `T5b-phone-forced-error`; the server's own page: `T5e-phone-server-error-page` |
| T5c | Reload recovers once the network does | Pass | canvas back after Reload |
| T6 | Credit: "Khalpat Inc." in Khalpat DotMatrix 13.64 px, links to khalpatinc.com, on screen at 390 and 1440 | Pass | hit area 119 × 44 |
| T6b | `og:image` absolute, served as an image, under 300 KB; canonical and theme-color set | Pass here | `og.jpg`, 96,287 B, `image/jpeg`. The absolute URL only answers once the branch is deployed. `14-og-share-image` |
| T7 | Contrast 4.5:1 or more in all four collections, desktop | Pass | lowest per item: take-home line 8.12, subtitle 5.13, hint 7.86, hint after the first move 5.13 (was 2.66 to 2.95), stone count 5.13, credit 8.95 |
| T7b | Same at 390: hint, credit, take-home line | Pass | lowest: hint 7.84, credit 8.93, take-home line 7.91 |
| T8 | Keyboard focus visible on every control | Pass | 2 px solid in the collection's accent, 3 px offset. `T8-desktop-focus-switcher` |
| T9 | D and R only with `?debug` | Pass | D without `?debug`: no overlay; with it: overlay |
| T10 | Reduced motion: no idle sway; the drag still works | Pass | 0.33% of pixels change over 2 s idle (sparkle only), against 5.62% with motion allowed; a drag changes 8.9% |
| T11 | Fonts self-hosted | Pass | 0 requests to Google Fonts |
| T12 | Touch targets 44 px or more at 390 | Pass | Reset and Mute drawn 40 × 40, switcher 44 × 33; every hit area 44 px |
| T13 | Taps (info) | Unmeasured on a GPU | Event Timing on a switcher tap: input delay 89 ms, event 112 ms; the first hover event waited 435 ms behind a render. Longest task 1,237 ms. All on software WebGL, where every frame is a long task. |
| T14 | Bytes on first load (info) | | 1,086 kB in 10 requests. The 3D chunk (322 kB) arrives at about 5.6 s, after the page has painted. |

Not checked: frame rate and the 2,400 stones on a real phone; Safari and WebKit (only Chromium is installed here);
Firefox; a screen reader beyond the labels in the code; the deployed build.

## States after the pass

| State | What the person sees |
|---|---|
| First paint | The collection's ground, title, take-home line, hint, controls and credit, before any 3D code arrives |
| Loading the bird | The chrome stays. The 3D code and the model finish downloading at about 5.6 to 6.2 s on the throttled profile; the pendant appears once its stones are set (not timed) |
| Before the first drag | Phone and up to 1280 px: "Drag and fling the bird" above Reset, plus the keys for a mouse user. From 1280 px: the full hint bottom left |
| After the first drag | The centred hint fades out (160 ms); the bottom-left hint fades to 55% and still passes 4.5:1 |
| Sound | Unchanged: the first grab unlocks and plays the clink; M or the button mutes, remembered |
| Reduced motion | No idle sway, no spin on release, toss or reset; the reset icon doesn't spin. Drag and fling still work |
| No WebGL | The still render and "This toy needs WebGL, which this browser has turned off, so here is a still. To drag the bird, turn on hardware acceleration or open it in another browser." Controls that can't work are hidden |
| WebGL lost | The still, "The graphics stopped responding. Reload to bring the pendant back." and Reload |
| Error | "The page didn't finish loading." "Part of it failed to load. Reload to try again." and Reload. No stack trace |
| 404 | "This page doesn't exist." "Merchant of Rocks is one page. The pendant is on the start page." and Open the pendant |
| Server error | The same error state as plain HTML, in the Pulses look |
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
| 6 Dec 2026 | Hint breakpoint at 1280 px | Between 768 and about 1150 px the bottom-left hint ran under the switcher |

## Open questions

- Deploying. Nothing in the repo or on GitHub deploys automatically: no Workers Builds check runs, no GitHub
  Actions, no deploy config committed. The steps are in the pull request. Sidd checks the Cloudflare dashboard
  (Workers & Pages, merchant-of-rocks, Settings, Build) to confirm whether a Git connection exists.
- At 390, at the far left of its idle sway, the chain passes behind the last letter or two of the title. The live
  build did the same with the longer collection names. Moving the bird further right would clip it.
- The still in the fallback is Sidd's og render, so it shows the original gold and silver rather than the current
  collection.

## Next

1. Deploy, then run `audit/scripts/acceptance.cjs` against the live address and check the share card in a real
   preview (the `og:image` URL only answers after deploy).
2. Check frame rate on a mid-range phone with `?debug` and D; if it drops, lower `pave.countMobile` in
   `src/lib/config.ts`.
3. Test in Safari on an iPhone: the hint, the 44 px targets and the drag.
