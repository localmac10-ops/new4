import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, AppState } from "react-native";

import {
  initialTierState,
  resolveTierWithHysteresis,
  type TierResolutionState,
} from "../core/motion/DeviceTierResolver.ts";
import { DEFAULT_MOTION_ENVIRONMENT, MotionContext, type MotionEnvironment } from "../core/motion/useMotion.ts";
import { DeviceCapabilityBridge } from "../services/native-bridge/DeviceCapabilityBridge.ts";

const POLL_MS = 30_000;

/**
 * Classifies the device at cold start and keeps re-checking thermal and battery
 * pressure. Without the native module (web preview) the tier stays at 1 and
 * only the OS reduce-motion setting is honored.
 */
export function MotionProvider({ children }: { readonly children: ReactNode }) {
  const [env, setEnv] = useState<MotionEnvironment>(DEFAULT_MOTION_ENVIRONMENT);
  const tierState = useRef<TierResolutionState | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      if (DeviceCapabilityBridge === null) {
        const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
        if (!cancelled) setEnv({ ...DEFAULT_MOTION_ENVIRONMENT, reduceMotion });
        return;
      }
      const snapshot = await DeviceCapabilityBridge.getCapabilitySnapshot();
      if (cancelled) return;
      tierState.current =
        tierState.current === null
          ? initialTierState(snapshot)
          : resolveTierWithHysteresis(tierState.current, snapshot, Date.now());
      setEnv({
        tier: tierState.current.tier,
        reduceMotion: snapshot.reduceMotionEnabled,
        reduceTransparency: snapshot.reduceTransparencyEnabled,
      });
    }

    const safeRefresh = () => void refresh().catch(() => undefined);
    safeRefresh();
    const interval = setInterval(() => {
      if (AppState.currentState === "active") safeRefresh();
    }, POLL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") safeRefresh();
    });
    return () => {
      cancelled = true;
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return <MotionContext.Provider value={env}>{children}</MotionContext.Provider>;
}
