import type { DeviceTier } from "../tokens/TieredSurfaces.ts";

export type ThermalState = "nominal" | "fair" | "serious" | "critical";
export type PlatformOS = "ios" | "android";

export interface DeviceCapabilitySnapshot {
  readonly platform: PlatformOS;
  readonly isLowRamDevice: boolean;
  /** Android PlayServicesDevicePerformance.mediaPerformanceClass (0 if unavailable) */
  readonly androidMediaPerformanceClass: number;
  /** iOS UIScreen.maximumFramesPerSecond (60 or 120) */
  readonly maxRefreshRateHz: number;
  readonly thermalState: ThermalState;
  readonly lowPowerModeEnabled: boolean;
  /** iOS 27 UIMutableTraits.systemPrefersReducedResourceUsage */
  readonly prefersReducedResourceUsage: boolean;
  /** iOS isReduceMotionEnabled OR Android ANIMATOR_DURATION_SCALE == 0 */
  readonly reduceMotionEnabled: boolean;
  readonly reduceTransparencyEnabled: boolean;
}

export interface TierResolutionState {
  readonly tier: DeviceTier;
  readonly lastDowngradeTimestampMs: number | null;
  /** Thermal pressure forced a downgrade this session. Blocks every later upgrade until the next cold start. */
  readonly thermalDropThisSession: boolean;
}

const HYSTERESIS_COOLDOWN_MS = 45_000;

export function classifyBaseDeviceTier(snapshot: DeviceCapabilitySnapshot): DeviceTier {
  if (
    snapshot.isLowRamDevice ||
    snapshot.lowPowerModeEnabled ||
    snapshot.prefersReducedResourceUsage ||
    snapshot.thermalState === "serious" ||
    snapshot.thermalState === "critical"
  ) {
    return 0;
  }

  if (snapshot.platform === "android") {
    if (snapshot.androidMediaPerformanceClass <= 30) return 0;
    if (snapshot.androidMediaPerformanceClass <= 33) return 1;
    return snapshot.thermalState === "fair" ? 1 : 2;
  }

  // iOS
  if (snapshot.maxRefreshRateHz >= 120 && snapshot.thermalState === "nominal") {
    return 2;
  }
  return 1;
}

/** Cold-start classification. */
export function initialTierState(snapshot: DeviceCapabilitySnapshot): TierResolutionState {
  return {
    tier: classifyBaseDeviceTier(snapshot),
    lastDowngradeTimestampMs: null,
    thermalDropThisSession: false,
  };
}

/** True when heat alone is what holds this snapshot below its cool-device tier. */
function isThermallyLimited(snapshot: DeviceCapabilitySnapshot, tier: DeviceTier): boolean {
  return classifyBaseDeviceTier({ ...snapshot, thermalState: "nominal" }) > tier;
}

/**
 * Downgrades immediately when pressure spikes. Upgrades only after
 * HYSTERESIS_COOLDOWN_MS, and never again in a session that had a thermal drop.
 */
export function resolveTierWithHysteresis(
  previous: TierResolutionState,
  snapshot: DeviceCapabilitySnapshot,
  nowMs: number,
): TierResolutionState {
  const candidate = classifyBaseDeviceTier(snapshot);

  if (candidate < previous.tier) {
    return {
      tier: candidate,
      lastDowngradeTimestampMs: nowMs,
      thermalDropThisSession:
        previous.thermalDropThisSession || isThermallyLimited(snapshot, candidate),
    };
  }

  if (candidate > previous.tier) {
    if (previous.thermalDropThisSession) return previous;
    if (
      previous.lastDowngradeTimestampMs !== null &&
      nowMs - previous.lastDowngradeTimestampMs < HYSTERESIS_COOLDOWN_MS
    ) {
      return previous;
    }
    return { ...previous, tier: candidate };
  }

  return previous;
}
