/**
 * The only place store pricing and paywall experiments are allowed to live.
 * Screens depend on this port, never on Superwall, StoreKit or Play Billing.
 */
export const StoreSkus = {
  annualTrial: "tattva_annual_2999_t3d",
  annualExit50: "tattva_annual_1499_exit50",
  monthly: "tattva_monthly_999",
  lifetime: "tattva_lifetime_5999",
  streakRestore: "tattva_restore_099",
} as const;
export type SkuKey = keyof typeof StoreSkus;
/** Products that unlock the app. The streak restore is a one-off and must never do that. */
export type PlanSkuKey = Exclude<SkuKey, "streakRestore">;

export const Placements = {
  onboardingComplete: "onboarding_complete",
  paywallAbandon: "paywall_abandon",
  strictModeGate: "strict_mode_gate",
  widgetProTap: "widget_pro_tap",
  taperPlanUnlock: "taper_plan_unlock",
  extraHabitGate: "extra_habit_gate",
  streakRestore: "streak_restore_099",
  lapsedWinback: "lapsed_winback",
} as const;
export type PlacementKey = keyof typeof Placements;

export interface StoreProduct {
  readonly skuKey: SkuKey;
  readonly productId: string;
  /** Store-localized price string, e.g. "$29.99". */
  readonly localizedPrice: string;
  readonly trialDays: number;
  /** True when the store could not be reached and the hardcoded reference price is shown. */
  readonly isFallbackPrice: boolean;
}

export type ProductCatalog = Readonly<Record<SkuKey, StoreProduct>>;

function fallback(skuKey: SkuKey, localizedPrice: string, trialDays: number): StoreProduct {
  return { skuKey, productId: StoreSkus[skuKey], localizedPrice, trialDays, isFallbackPrice: true };
}

/** Reference USD prices from the PDR, shown only until real store prices load. */
export const FALLBACK_CATALOG: ProductCatalog = {
  annualTrial: fallback("annualTrial", "$29.99", 3),
  annualExit50: fallback("annualExit50", "$14.99", 0),
  monthly: fallback("monthly", "$9.99", 0),
  lifetime: fallback("lifetime", "$59.99", 0),
  streakRestore: fallback("streakRestore", "$0.99", 0),
};

export type PurchaseOutcome =
  | { readonly type: "purchased" }
  | { readonly type: "cancelled" }
  | { readonly type: "pending" }
  | { readonly type: "failed"; readonly message: string }
  /** No store connection is configured in this build. */
  | { readonly type: "unavailable" };

export interface StorePricingPort {
  getProducts(): Promise<ProductCatalog>;
  purchase(sku: SkuKey): Promise<PurchaseOutcome>;
  /** Resolves true when an active entitlement was restored. */
  restore(): Promise<boolean>;
  isEntitled(): Promise<boolean>;
  /**
   * Gives a remotely configured Superwall paywall the chance to replace the
   * hardcoded screen for this placement. Resolves true if it was presented.
   */
  presentRemotePaywall(placement: PlacementKey): Promise<boolean>;
}
