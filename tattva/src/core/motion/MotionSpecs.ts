import type { DeviceTier } from "../tokens/TieredSurfaces.ts";

export interface SpringSpec {
  readonly kind: "spring";
  readonly dampingRatio: number;
  readonly stiffness: number;
  readonly mass: number;
}

export interface TimingSpec {
  readonly kind: "timing";
  readonly durationMs: number;
  readonly gpuCompositeOnly: boolean;
}

export type MotionSpec = SpringSpec | TimingSpec;

export const MotionTokens = {
  /** Critically damped (zero overshoot) — Ledger counters, tab switches, quick urge logs */
  tattvaSnappy: {
    kind: "spring",
    dampingRatio: 1.0,
    stiffness: 1500,
    mass: 1.0,
  },
  /** Smooth expansion — Hero Ledger card, 60-second breathing pacer */
  tattvaGentle: {
    kind: "spring",
    dampingRatio: 0.85,
    stiffness: 300,
    mass: 1.0,
  },
  /** Subtle bounce — +$X.XX SAVED receipt stamp & COMMITTED pact stamp (Tier 1/2 only) */
  tattvaCelebration: {
    kind: "spring",
    dampingRatio: 0.6,
    stiffness: 300,
    mass: 1.0,
  },
  /** Tier 0 budget Android locked-60fps composite-only fallback */
  tattvaTier0Composite: {
    kind: "timing",
    durationMs: 220,
    gpuCompositeOnly: true,
  },
  /** Accessibility reduced-motion crossfade */
  tattvaReduced: {
    kind: "timing",
    durationMs: 150,
    gpuCompositeOnly: true,
  },
} as const satisfies Record<string, MotionSpec>;

export type MotionRole = "snappy" | "gentle" | "celebration";

export function resolveMotionSpec(
  role: MotionRole,
  tier: DeviceTier,
  reduceMotionEnabled: boolean,
): MotionSpec {
  if (reduceMotionEnabled) {
    return MotionTokens.tattvaReduced;
  }
  if (tier === 0) {
    return MotionTokens.tattvaTier0Composite;
  }
  switch (role) {
    case "snappy":
      return MotionTokens.tattvaSnappy;
    case "gentle":
      return MotionTokens.tattvaGentle;
    case "celebration":
      return MotionTokens.tattvaCelebration;
  }
}

/**
 * Physical damping coefficient for a spring spec: c = 2 * ratio * sqrt(stiffness * mass).
 * Reanimated's physics springs take this value, not the ratio.
 */
export function springDampingCoefficient(spec: SpringSpec): number {
  return 2 * spec.dampingRatio * Math.sqrt(spec.stiffness * spec.mass);
}
