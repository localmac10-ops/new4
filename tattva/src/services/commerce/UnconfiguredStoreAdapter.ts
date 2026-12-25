import { FALLBACK_CATALOG, type StorePricingPort } from "./StorePricingPort.ts";

/**
 * Used when no Superwall key is present in the build. `grantOnPurchase` exists
 * only so the web preview and development builds can walk past the paywall; a
 * store build without keys never grants anything. `previouslyEntitled` keeps a
 * preview purchase across restarts, as a real store would.
 */
export function createUnconfiguredStoreAdapter(grantOnPurchase: boolean, previouslyEntitled: boolean): StorePricingPort {
  let entitled = grantOnPurchase && previouslyEntitled;
  return {
    getProducts: async () => FALLBACK_CATALOG,
    purchase: async (sku) => {
      if (!grantOnPurchase) return { type: "unavailable" };
      if (sku !== "streakRestore") entitled = true;
      return { type: "purchased" };
    },
    restore: async () => entitled,
    isEntitled: async () => entitled,
    presentRemotePaywall: async () => false,
  };
}
