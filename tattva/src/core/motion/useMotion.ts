import { createContext, useContext } from "react";
import { withSpring, withTiming } from "react-native-reanimated";

import { TieredSurfaces, type DeviceTier, type SurfaceStyle } from "../tokens/TieredSurfaces.ts";
import {
  resolveMotionSpec,
  springDampingCoefficient,
  type MotionRole,
  type MotionSpec,
} from "./MotionSpecs.ts";

export interface MotionEnvironment {
  readonly tier: DeviceTier;
  readonly reduceMotion: boolean;
  readonly reduceTransparency: boolean;
}

export const DEFAULT_MOTION_ENVIRONMENT: MotionEnvironment = {
  tier: 1,
  reduceMotion: false,
  reduceTransparency: false,
};

export const MotionContext = createContext<MotionEnvironment>(DEFAULT_MOTION_ENVIRONMENT);

/** Builds the Reanimated animation for a hardcoded spec. Assign the result to a shared value. */
export function animateTo(toValue: number, spec: MotionSpec): number {
  if (spec.kind === "timing") return withTiming(toValue, { duration: spec.durationMs });
  return withSpring(toValue, {
    stiffness: spec.stiffness,
    damping: springDampingCoefficient(spec),
    mass: spec.mass,
  });
}

export interface Motion extends MotionEnvironment {
  readonly surface: SurfaceStyle;
  /** Reduced motion: only opacity may animate. */
  readonly opacityOnly: boolean;
  /** Reduced motion or Tier 0: opacity and translateY only, no scale, rotation or blur. */
  readonly flat: boolean;
  spec(role: MotionRole): MotionSpec;
  to(toValue: number, role: MotionRole): number;
}

export function useMotion(): Motion {
  const env = useContext(MotionContext);
  const spec = (role: MotionRole) => resolveMotionSpec(role, env.tier, env.reduceMotion);
  return {
    ...env,
    surface: TieredSurfaces[env.reduceTransparency ? 0 : env.tier],
    opacityOnly: env.reduceMotion,
    flat: env.reduceMotion || env.tier === 0,
    spec,
    to: (toValue, role) => animateTo(toValue, spec(role)),
  };
}
