import { Platform } from "react-native";

import type { StorePricingPort } from "./StorePricingPort.ts";
import { createUnconfiguredStoreAdapter } from "./UnconfiguredStoreAdapter.ts";

/** Public Superwall keys, injected at build time. */
const SUPERWALL_KEYS: Readonly<Record<string, string | undefined>> = {
  ios: process.env.EXPO_PUBLIC_SUPERWALL_IOS_KEY,
  android: process.env.EXPO_PUBLIC_SUPERWALL_ANDROID_KEY,
};

export function createStorePricingPort(previouslyEntitled: boolean): StorePricingPort {
  const apiKey = SUPERWALL_KEYS[Platform.OS];
  if (apiKey === undefined || apiKey === "") {
    return createUnconfiguredStoreAdapter(
      __DEV__ || process.env.EXPO_PUBLIC_TATTVA_PREVIEW_COMMERCE === "1",
      previouslyEntitled,
    );
  }
  // Required lazily so the native Superwall module is never touched on web or in keyless builds.
  const { createSuperwallAdapter } = require("./SuperwallAdapter.ts") as typeof import("./SuperwallAdapter.ts");
  return createSuperwallAdapter(apiKey);
}
