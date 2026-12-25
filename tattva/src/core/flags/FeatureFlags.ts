import type { DeviceTier } from "../tokens/TieredSurfaces.ts";

export type FlagState =
  | { readonly mode: "on" }
  | { readonly mode: "off" }
  | { readonly mode: "tier_gated"; readonly minTier: DeviceTier };

export const FeatureFlags = {
  // v1 Active Features
  burnedVsSavedLedger: { mode: "on" },
  androidReelsShortsOnlyBlocking: { mode: "on" },
  androidFriendSentReelGraceSwipe: { mode: "on" },
  androidOemFixWizard: { mode: "on" },
  shieldHealthHeartbeat: { mode: "on" },
  zeroPiiCloudBackup: { mode: "on" },
  holographicFoilShader: { mode: "tier_gated", minTier: 2 },
  liveModalBlur: { mode: "tier_gated", minTier: 1 },
  celebrationParticles: { mode: "tier_gated", minTier: 2 },

  // Way Ahead (v2 -> v4 Future Coding Session Hooks — strictly Off in v1)
  v2LiveActivitiesAndLiveUpdates: { mode: "off" },
  v2VoiceFirstUrgeLogging: { mode: "off" },
  v3OnDevicePrivateAiCoach: { mode: "off" },
  v3BiometricHrvCravingNudges: { mode: "off" },
  v4RealMoneyAutoSweep: { mode: "off" },
} as const satisfies Record<string, FlagState>;

export type FeatureFlagKey = keyof typeof FeatureFlags;

export function isFeatureEnabled(key: FeatureFlagKey, deviceTier: DeviceTier): boolean {
  const flag = FeatureFlags[key];
  switch (flag.mode) {
    case "on":
      return true;
    case "off":
      return false;
    case "tier_gated":
      return deviceTier >= flag.minTier;
  }
}
