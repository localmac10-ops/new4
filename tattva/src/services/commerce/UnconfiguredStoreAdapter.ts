import { FALLBACK_CATALOG, type StorePricingPort } from "./StorePricingPort.ts";

/**
 * Used when no Superwall key is present in the build. `grantOnPurchase` exists
 * only so the web preview and development builds can walk past the paywall; a
 * store build without keys never grants anything.
 */
export function createUnconfiguredStoreAdapter(grantOnPurchase: boolean): StorePricingPort {
  let entitled = false;
  return {
    getProducts: async () => FALLBACK_CATALOG,
    purchase: async () => {
      if (!grantOnPurchase) return { type: "unavailable" };
      entitled = true;
      return { type: "purchased" };
    },
    restore: async () => entitled,
    isEntitled: async () => entitled,
    presentRemotePaywall: async () => false,
  };
}
