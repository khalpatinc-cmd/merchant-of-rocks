# MERCHANT OF ROCKS: motion, as built  6 December 2026

Product-identity mode: the motion is the toy's own and is unchanged, except where reduced motion and the new
states needed it. Rows marked *new* or *changed* are this pass.

| Element | Trigger | Property | Duration and easing | Reduced motion | Job |
|---|---|---|---|---|---|
| Pendant swing (signature) | Drag, fling, Space | Verlet rope, fixed 1/120 s step | physics | Kept: the person moves it | Signature |
| Spin on release or toss | Fling, Space | twist spring | physics | *changed*: no spin added | Respond |
| Idle sway | Always, when not dragged | wind on the rope | physics | *changed*: off; the bird hangs still | Life at rest |
| Reset | Reset button | rope recentre, twist spring, icon rotates −360° | spring 140 / 13 / 0.9 | *changed*: faces front at once, icon still | Respond |
| Collection switch | 1 to 4, switcher | materials and lights, page ground, chrome colour and radius | 700 ms eased, specular flash at 45% | Kept: colour, not travel | Orient |
| Reset button *changed* | Press | scale 0.92 (the hover grow went with the move into the rail) | spring 520 / 18 / 0.6 | Kept | Respond |
| Loading line *new* | Page opens, until the stones are set | "Loading the pendant", then the drag hint in its place | 0 ms swap | Same | Status |
| Hint *changed* | First drag or toss | opacity 0.72 → 0, at every width | 160 ms, `cubic-bezier(.4, 0, 1, 1)` | Kept: no travel | Respond |
| Chosen collection in the rail *new* | Pick a collection | chip outline and wash (phone), accent fill (768 px and up) | `transition-colors`, 150 ms | Kept: colour, not travel | Orient |
| Cursor over the bird *new* | Mouse over, press, release | `grab` → `grabbing` → `grab` | 0 ms | Same | Respond |
| State buttons *new* | Press | scale 0.97 | 100 ms | Kept | Respond |
| Focus ring *new* | Keyboard focus | outline appears | 0 ms | Same | Respond |

Rules kept: transform and opacity in the DOM; the canvas pauses with the tab (browser); the device pixel ratio is
capped at 2 by the performance monitor. On first render only the idle sway moves.

Checked with Playwright on the phone profile: under `prefers-reduced-motion: reduce`, 0.29% of pixels change over
2 s idle (sparkle only), against 5.38% with motion allowed, and a drag still moves the bird. Not checked: dropped
frames on a real phone GPU.
