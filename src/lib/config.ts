/**
 * Merchant of Rocks — central tunables.
 * Every magic number that affects look or feel lives here.
 */

export const CONFIG = {
  model: {
    url: "/models/dodo.glb",
    /** Attach point (bail) in model space — becomes the pivot origin. */
    attachPoint: [-0.014, 0.5475, 0.0016] as [number, number, number],
    /** Default 3/4 view: beak toward camera-left. */
    defaultYaw: -0.62,
    defaultPitch: 0.05,
  },

  camera: {
    position: [0, -0.1, 2.75] as [number, number, number],
    fov: 34,
    /**
     * The narrowest half-width (world units at the rope plane) the view keeps.
     * On tall, narrow screens the camera pulls back until this much fits, so the
     * whole bird stays on a phone. Wide screens already show more than this, so
     * their framing is unchanged.
     */
    minHalfWidth: 0.62,
    /**
     * When the camera has pulled back, it also moves this far left (world
     * units), so the chain hangs to the right of the title block instead of
     * through it. The bird's body sits right of its chain, so it still fits.
     */
    narrowShiftX: 0.12,
    near: 0.1,
    far: 60,
  },

  regions: {
    /** Texture decode resolution for classification sampling. */
    sampleSize: 1024,
    accentHue: [25, 68] as [number, number],
    accentSatMin: 0.34,
    accentValMin: 0.16,
    eyeHue: [185, 265] as [number, number],
    eyeSatMin: 0.3,
    paveSatMax: 0.3,
    paveValMin: 0.18,
    /** Neighbour-majority smoothing passes to kill highlight speckle. */
    smoothingPasses: 2,
  },

  pave: {
    countDesktop: 2400,
    countMobile: 1200,
    /** Base stone radius (model units, model normalized to ~1 unit tall). */
    radius: 0.0062,
    /** Minimum centre distance as a multiple of radius (Poisson). */
    minDistFactor: 1.62,
    /** Lift along surface normal so the girdle sits in the metal. */
    normalOffset: 0.0018,
    scaleJitter: 0.15,
    roughness: 0.02,
    ior: 2.4,
    envMapIntensity: 1.5,
    specularIntensity: 1.0,
    sparkle: {
      power: 32,
      gain: 1.35,
      /** Twinkle cycles per second. */
      speed: 0.9,
      /** Fraction of the cycle the stone is actually lit. */
      duty: 0.16,
    },
  },

  rope: {
    nodes: 16,
    /** Total rope length in world units. */
    length: 1.72,
    anchor: [0, 2.05, 0] as [number, number, number],
    gravity: -7.4,
    damping: 0.988,
    iterations: 10,
    fixedStep: 1 / 120,
    maxSubsteps: 6,
    /** Clamp for the accumulator after a tab blur. */
    maxDelta: 0.25,
    windAmplitude: 0.5,
    windSpeed: 0.42,
  },

  chain: {
    links: 84,
    linkRadius: 0.026,
    tubeRadius: 0.0075,
    /** Flatten factor on the link's minor axis (Cuban look). */
    flatten: 0.55,
    twist: 0.22,
  },

  bail: {
    radius: 0.055,
    tube: 0.014,
  },

  interaction: {
    /** Seconds of pointer history used for the release impulse. */
    velocityWindow: 0.08,
    followLerp: 0.42,
    flingScale: 0.85,
    maxFlingSpeed: 4.6,
    /** Horizontal fling speed -> angular velocity. */
    twistFromFling: 2.6,
    twistSpring: 3.4,
    twistDamping: 1.05,
    tossImpulse: 2.8,
  },

  flares: {
    poolSize: 24,
    /** Gems scored per evaluation pass. */
    scanBatch: 200,
    /** Evaluate every N frames. */
    scanInterval: 2,
    threshold: 0.9965,
    minLife: 0.12,
    maxLife: 0.25,
    size: 0.19,
  },

  bloom: {
    intensity: 0.85,
    threshold: 0.9,
    smoothing: 0.22,
  },

  audio: {
    partials: [1, 2.76, 5.4],
    baseFreq: [2200, 3400] as [number, number],
    attack: 0.002,
    decay: [0.06, 0.18] as [number, number],
    maxPerSecond: 12,
    gain: 0.22,
  },

  theme: {
    /** Cross-theme tween duration in ms. */
    transitionMs: 700,
    /** Specular flash peak position within the tween (0..1). */
    flashAt: 0.45,
    flashGain: 2.1,
  },

  perf: {
    dprRange: [1, 2] as [number, number],
    lowerBoundFps: 45,
    upperBoundFps: 58,
  },
} as const;

export const isMobileDevice = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);
