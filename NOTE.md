# Note

## What I was going for

Dodo Payments' mascot as a piece of high jewellery, not a 3D logo. The whole
toy rests on one idea: a bird you can pick up, swing and watch catch the light.
Everything else — the pavé, the chain, the clink — exists to make that one
gesture feel expensive.

## Decisions worth explaining

**Classifying the model instead of authoring materials.** The GLB arrives as a
single mesh with one texture, so I read the texture back and let the artwork
tell me where the stones, the gold and the sapphire eye are. That keeps the
toy honest: if the asset is re-baked with a different gold layout, the pavé
follows automatically. The cost is a one-time CPU pass at load and a smoothing
step to stop specular highlights in the texture from being misread as gold.

**Real stones, not a sparkle texture.** ~2,400 instanced round-brilliants beat
any normal-map trick because they occlude and catch the rim light at grazing
angles. Making them one draw call was non-negotiable; making the sparkle a
shader term rather than animated emissive kept the bloom threshold meaningful,
so only genuine highlights bloom.

**No transmission.** Physically, diamonds refract. Practically, transmission at
this instance count is unaffordable and — against a dark backdrop — reads worse
than a very low-roughness, high-IOR specular. This is the one place I chose the
look over the physics on purpose.

**Verlet over a physics engine.** The whole interaction is one rope and one
pendant. A 16-node Verlet chain in ~150 lines gives a better-feeling swing than
a general solver, is deterministic, runs at a fixed 120 Hz independent of
render rate, and adds nothing to the bundle.

**Procedural lighting.** No remote HDRIs, deliberately: the scene must light up
identically offline, on first paint, with no third-party fetch that can hang
behind Suspense. Lightformers also let the rim light be tinted per collection,
which is what sells the theme switch.

## Things I'd do next

- Real refraction on a handful of hero stones (the eye, a few crown stones)
  while the rest stay specular-only.
- Per-stone occlusion from the bird's own silhouette — currently every stone
  sees the full environment.
- A second rope mode: pin the chain to the pointer so the piece can be dangled
  and reeled, not just flung.
- Reduced-motion and low-power fallbacks that drop to a still, hero-lit render.

## Known limitations

- The stone count settles slightly under target on dense-UV models because the
  Poisson rejection prefers even spacing over hitting an exact quota.
- On software-rendered WebGL (no GPU) the simulation runs in slow motion by
  design — the substep cap protects correctness rather than pace.
- Audio can only start after the first user gesture, per browser policy, so the
  very first grab unlocks it.
