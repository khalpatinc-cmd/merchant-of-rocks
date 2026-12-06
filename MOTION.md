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
| Buttons | Hover (mouse), press | scale 1.06 / 0.92 | spring 520 / 18 / 0.6 | Kept | Respond |
| Phone hint *new* | First drag or toss | opacity 0.7 → 0 | 160 ms, `cubic-bezier(.4, 0, 1, 1)` | Kept: no travel | Respond |
| Desktop hint | First drag or toss | opacity 0.7 → 0.55 | 500 ms ease | Kept | Respond |
| State buttons *new* | Press | scale 0.97 | 100 ms | Kept | Respond |
| Focus ring *new* | Keyboard focus | outline appears | 0 ms | Same | Respond |

Rules kept: transform and opacity in the DOM; the canvas pauses with the tab (browser); the device pixel ratio is
capped at 2 by the performance monitor. On first render only the idle sway moves.

Checked with Playwright on the phone profile: under `prefers-reduced-motion: reduce`, 0.33% of pixels change over
2 s idle (sparkle only), against 5.62% with motion allowed, and a drag still moves the bird. Not checked: dropped
frames on a real phone GPU.
