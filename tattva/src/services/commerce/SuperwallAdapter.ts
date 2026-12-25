import { useSuperwallStore, type ProductResponse } from "expo-superwall";
import { Platform } from "react-native";

import {
  FALLBACK_CATALOG,
  Placements,
  StoreSkus,
  type PlacementKey,
  type ProductCatalog,
  type SkuKey,
  type StorePricingPort,
  type StoreProduct,
} from "./StorePricingPort.ts";

const SKU_KEYS = Object.keys(StoreSkus) as SkuKey[];

function toStoreProduct(skuKey: SkuKey, response: ProductResponse | undefined): StoreProduct {
  if (response === undefined || response.localizedPrice === "") return FALLBACK_CATALOG[skuKey];
  return {
    skuKey,
    productId: response.productIdentifier,
    localizedPrice: response.localizedPrice,
    trialDays: response.hasFreeTrial ? response.trialPeriodDays : 0,
    isFallbackPrice: false,
  };
}

/**
 * Superwall owns StoreKit 2 (iOS) and Play Billing (Android) underneath.
 * The zustand store is used directly so commerce stays outside the React tree.
 */
export function createSuperwallAdapter(apiKey: string): StorePricingPort {
  const superwall = () => useSuperwallStore.getState();
  const configured = superwall().configure(apiKey);

  return {
    async getProducts(): Promise<ProductCatalog> {
      try {
        await configured;
        const responses = await superwall().products(SKU_KEYS.map((k) => StoreSkus[k]));
        const byId = new Map(responses.map((r) => [r.productIdentifier, r]));
        return {
          annualTrial: toStoreProduct("annualTrial", byId.get(StoreSkus.annualTrial)),
          annualExit50: toStoreProduct("annualExit50", byId.get(StoreSkus.annualExit50)),
          monthly: toStoreProduct("monthly", byId.get(StoreSkus.monthly)),
          lifetime: toStoreProduct("lifetime", byId.get(StoreSkus.lifetime)),
          streakRestore: toStoreProduct("streakRestore", byId.get(StoreSkus.streakRestore)),
        };
      } catch {
        return FALLBACK_CATALOG;
      }
    },

    async purchase(sku) {
      try {
        await configured;
        const result = await superwall().purchase(StoreSkus[sku]);
        if (result.type === "failed") {
          return { type: "failed", message: result.error ?? "Purchase failed" };
        }
        return { type: result.type };
      } catch (error) {
        return { type: "failed", message: error instanceof Error ? error.message : "Purchase failed" };
      }
    },

    async restore() {
      await configured;
      const result = await superwall().restorePurchases();
      if (result.result !== "restored") return false;
      return (await superwall().getEntitlements()).active.length > 0;
    },

    async isEntitled() {
      await configured;
      return (await superwall().getEntitlements()).active.length > 0;
    },

    async presentRemotePaywall(placement: PlacementKey) {
      try {
        await configured;
        const name = Placements[placement];
        const result: unknown = await superwall().getPresentationResult(name, { platform: Platform.OS });
        const willPresent =
          typeof result === "object" && result !== null && (result as { type?: unknown }).type === "Paywall";
        if (!willPresent) return false;
        await superwall().registerPlacement(name);
        return true;
      } catch {
        return false;
      }
    },
  };
}
