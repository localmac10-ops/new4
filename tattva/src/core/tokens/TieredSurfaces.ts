import { Colors } from "./Colors.ts";

export type DeviceTier = 0 | 1 | 2;

export interface SurfaceStyle {
  readonly cardBackground: string;
  readonly modalBackdrop: string;
  readonly useLiveBlur: boolean;
  readonly blurIntensity: number;
  readonly useHolographicFoil: boolean;
  readonly useParticles: boolean;
  readonly targetFps: 60 | 120;
}

export const TieredSurfaces: Readonly<Record<DeviceTier, SurfaceStyle>> = {
  0: {
    cardBackground: Colors.bgElevated,
    modalBackdrop: Colors.bgModalSolid,
    useLiveBlur: false,
    blurIntensity: 0,
    useHolographicFoil: false,
    useParticles: false,
    targetFps: 60,
  },
  1: {
    cardBackground: Colors.bgElevated,
    modalBackdrop: "#0A0A0CD9",
    useLiveBlur: true,
    blurIntensity: 18,
    useHolographicFoil: false,
    useParticles: false,
    targetFps: 60,
  },
  2: {
    cardBackground: Colors.bgElevated,
    modalBackdrop: "#0A0A0CCC",
    useLiveBlur: true,
    blurIntensity: 28,
    useHolographicFoil: true,
    useParticles: true,
    targetFps: 120,
  },
} as const;
