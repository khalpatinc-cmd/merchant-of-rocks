# Merchant of Rocks

An interactive visual toy for **Dodo Payments**: the Dodo mascot, re-cut as a
fully pavé-set pendant, hanging from a Cuban chain that you can grab, swing and
fling. Four jewellery "collections" re-tint the whole scene — stones, metal,
lighting and UI — in a single eased transition.

Live surface: a single page, no chrome, no scroll. Everything happens on the
canvas.

## Run it

```sh
bun install      # or: npm install
bun run dev      # http://localhost:8080
```

Build: `bun run build` (or `npm run build`). The page's chrome renders on the
server; the WebGL scene is its own chunk, mounted on the client after first
paint. The build targets Cloudflare Workers. To serve the production build
locally: `npx wrangler dev --config .output/server/wrangler.json`.

Live: https://merchant-of-rocks.khalpatinc.workers.dev

## Controls

| Input | Action |
| --- | --- |
| Drag the bird | Grab and swing the pendant; releasing flings it with your pointer's velocity and spins it |
| `Space` | Toss the pendant with a random sideways impulse |
| `1` – `4` | Switch collection (Pulses, Terminal, Bumblebee, Bubblegum) |
| `↑` / `↓` (or `←` / `→`) in the collections rail | Move through collections with the keyboard |
| `M` | Mute / unmute the stone clinks |
| `D` | Dev overlay — FPS, draw calls, triangles, DPR, quality scale. Only with `?debug` in the URL |
| `R` | Region debug — flat colours for the classified pavé / accent / eye areas. Only with `?debug` in the URL |

Touch works the same way; the canvas sets `touch-action: none` so a drag never
scrolls the page.

The controls sit in one rail on the left edge: the four collections, then Reset
(brings the bird back to the centre) and Mute. On a phone the rail shows each
collection as a chip in its own accent and corner shape, and the collection's
name sits above the title at the bottom of the screen. From 768 px the rail
spells out every name, and the title moves to the top left.

## The four collections

| Collection | Stones | Metal | Eye | UI |
| --- | --- | --- | --- | --- |
| **Pulses** | White diamond | Platinum `#D9D6D0` + yellow gold `#F5C45A` | Tsavorite `#4FD86A` | Dodo lime accents, soft radius |
| **Terminal** | Blue sapphire `#2446D6` | White gold `#E6E2DA` | White diamond | Monospace, zero radius |
| **Bumblebee** | Canary diamond `#FFD23F` | Yellow gold | Black onyx `#0B0B0D` | Amber, 16px radius |
| **Bubblegum** | Pink sapphire `#FF5FA8` | Rose gold `#EDB59E` | White diamond | Magenta, pill radius |

Switching tweens every material and light over 700 ms with an eased curve and a
mid-transition specular flash, so the piece reads as being re-lit rather than
re-coloured.

## How it works

**Region classification** (`src/lib/regions.ts`) — the GLB ships one mesh with a
1024² base-colour texture. At load the texture is rasterised to an offscreen
canvas and every triangle is sampled at its three vertex UVs plus its centroid.
Samples convert to HSV and vote: warm hue with saturation → *accent* (gold),
saturated blue → *eye*, bright and desaturated → *pavé*. A neighbour-majority
smoothing pass over position-welded triangle fans removes highlight noise, then
the index is rebuilt sorted by region so three `geometry.groups` can drive a
three-material array. A luminance-only copy of the base colour is derived for
re-tinting the metal underlay.

**Pavé** (`src/lib/sampleGems.ts`, `src/components/Pave.tsx`) — stones are
Poisson-disk sampled by area-weighted rejection on the pavé triangles only,
using a spatial hash for O(1) neighbour queries; ~2,400 desktop / 1,200 mobile,
memoised so re-renders are free. All of them are one `InstancedMesh` of a
32-triangle round-brilliant approximation. Sparkle is a shader term injected via
`onBeforeCompile`: a tight specular lobe against the shared key-light direction,
gated by a per-instance phase so only a few stones cross the bloom threshold at
any moment.

**Physics** (`src/lib/rope.ts`) — a dependency-free Verlet rope, 16 nodes, fixed
1/120 s timestep with an accumulator, substep cap and delta clamp so a
backgrounded tab cannot explode the sim. Distance constraints are solved 10×
per step. Grabbing pins the tail node; release converts an 80 ms pointer-velocity
window into an impulse plus angular velocity, so a hard fling makes the bird
spin on a damped torsional spring.

**Light and sparkle** (`src/components/Flares.tsx`) — no remote HDRIs. The
environment is a procedural studio of `Lightformer` strips, a ring and a
theme-tinted rim. Every other frame a rotating window of 200 stones is scored on
the CPU against the half-vector; the best spawn short-lived additive star
sprites from a fixed pool of 24, which bloom picks up.

**Sound** (`src/lib/audio.ts`) — synthesised Web Audio, no files: three
inharmonic partials (1 : 2.76 : 5.40) at 2.2–3.4 kHz, 2 ms attack, 60–180 ms
decay, randomly panned. Fired on grab, release and swing reversals, capped at 12
per second. Mute persists in `localStorage`.

**Asset budget** — the GLB ships geometry plus one texture: 21,100 triangles,
meshopt-compressed, with a single 1024² WebP base colour (576 kB total). The
normal and metallic-roughness maps the generator produced are deleted at build
time because the app authors its own materials and never samples them, and the
base colour is stored at the exact resolution `regions.ts` rasterises it to. The
document preloads the model so the download starts before hydration.

**Performance** — drei's `PerformanceMonitor` adapts device pixel ratio and the
active stone count; the dev overlay shows the resulting draw calls and triangle
count.

## Where to tune things

Every number lives in `src/lib/config.ts` — camera, gem size and density,
sparkle, rope, chain, fling feel, flares, bloom, audio and the theme transition.
Palettes live in `src/lib/themes.ts`. The key-light direction shared by the
shader, the flare scorer and the scene lights is `src/lib/keyLight.ts`.

## Credits

The base mesh was generated with [Tripo](https://www.tripo3d.ai) from a
reference render I art-directed, then cut, decimated and compressed with
`@gltf-transform` (meshopt + WebP). Everything else — classification, pavé,
physics, lighting, sound, interface — is code in this repository.
