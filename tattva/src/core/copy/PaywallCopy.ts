export type SelectedPlan = "annual" | "monthly" | "lifetime";

export const PaywallCopy = {
  step1Headline: "We want you to reclaim your first week for free.",
  step1TrustPill: "No Payment Due Now",
  step1Cta: "Try for $0.00",

  step2Headline: "We'll send a reminder before your trial ends.",
  step2Subhead: "As long as notifications are enabled, you'll never get caught off guard.",
  step2Cta: "Continue for $0.00",

  step3HeadlineForPlan: (plan: SelectedPlan): string => {
    switch (plan) {
      case "annual":
        return "Start your 3-day FREE trial to continue";
      case "monthly":
        return "Unlock Taत्त्व to reclaim faster";
      case "lifetime":
        return "Own Taत्त्व forever — one payment";
    }
  },
  step3CtaForPlan: (plan: SelectedPlan): string => {
    switch (plan) {
      case "annual":
        return "Start 3-Day Free Trial";
      case "monthly":
        return "Continue Monthly";
      case "lifetime":
        return "Unlock Lifetime Access";
    }
  },
  planTitle: (plan: SelectedPlan): string => {
    switch (plan) {
      case "annual":
        return "Annual";
      case "monthly":
        return "Monthly";
      case "lifetime":
        return "Lifetime";
    }
  },
  /** The full billed amount is always the primary price (Play policy: never lead with a divided monthly figure). */
  planPriceLine: (plan: SelectedPlan, localizedPrice: string): string => {
    switch (plan) {
      case "annual":
        return `${localizedPrice}/year`;
      case "monthly":
        return `${localizedPrice}/month`;
      case "lifetime":
        return `${localizedPrice} once`;
    }
  },
  planDetailLine: (plan: SelectedPlan, trialDays: number): string => {
    switch (plan) {
      case "annual":
        return trialDays > 0 ? `${trialDays}-day free trial, then billed yearly` : "Billed yearly";
      case "monthly":
        return "No trial · billed monthly";
      case "lifetime":
        return "One payment · no subscription";
    }
  },
  autoRenewTerms: (plan: SelectedPlan, localizedPrice: string, trialDays: number): string => {
    switch (plan) {
      case "annual":
        return trialDays > 0
          ? `Free for ${trialDays} days, then ${localizedPrice} per year. Renews automatically every year until cancelled. Cancel anytime in your store account settings at least 24 hours before renewal.`
          : `${localizedPrice} per year. Renews automatically every year until cancelled. Cancel anytime in your store account settings at least 24 hours before renewal.`;
      case "monthly":
        return `${localizedPrice} per month. Renews automatically every month until cancelled. Cancel anytime in your store account settings at least 24 hours before renewal.`;
      case "lifetime":
        return `One-time payment of ${localizedPrice}. No renewal.`;
    }
  },
  referencePriceNote: "Final price is confirmed by your store before you pay.",
  exitHeadline: (formattedMonthlyBurn: string): string =>
    `Don't go back to burning ${formattedMonthlyBurn}/month.`,
  exitOfferBadge: "ONE-TIME 50% OFF FIRST YEAR",
  exitOfferPriceLine: (localizedPrice: string): string => `${localizedPrice} for your first year`,
  exitOfferTerms: (offerPrice: string, regularPrice: string): string =>
    `${offerPrice} for the first year, then ${regularPrice} per year. Renews automatically until cancelled. Cancel anytime in your store account settings at least 24 hours before renewal.`,
  exitLifetimeCta: (localizedPrice: string): string => `Or own it forever for ${localizedPrice}`,
  exitDecline: "Back to plans",
  close: "Close",
  restoreLabel: "Restore Purchases",
  privacyLabel: "Privacy Policy",
  termsLabel: "Terms of Use",
  purchasePending: "Your purchase is pending approval. Your Ledger unlocks as soon as the store confirms it.",
  purchaseFailed: "The store could not complete that purchase. You have not been charged.",
  purchaseUnavailable: "Purchases are not available in this build.",
  restoreNothingFound: "No active purchase was found for this store account.",
  lapsedBanner: "Your access has ended. Your Ledger is safe — unlock to keep reclaiming.",
  lapsedCta: "Unlock Taत्त्व",
  gateTitle: "This needs Taत्त्व unlocked",
} as const;
