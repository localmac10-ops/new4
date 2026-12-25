import type { Platform } from "react-native";

import type { BurnProfile, ReclaimEvent } from "../../core/math/types.ts";
import type { AnalyticsTracker } from "../../services/analytics/MixpanelTracker.ts";
import type { ProductCatalog, PlanSkuKey } from "../../services/commerce/StorePricingPort.ts";
import type { OnboardingAnswers } from "./OnboardingStep.ts";

export interface PaywallController {
  readonly catalog: ProductCatalog;
  readonly busy: boolean;
  /** Result of the last purchase or restore attempt, already worded for the user. */
  readonly message: string | null;
  buy(sku: PlanSkuKey): void;
  restore(): void;
}

/** Everything a step screen may read or do. Steps hold no navigation or storage logic of their own. */
export interface StepProps {
  readonly answers: OnboardingAnswers;
  readonly patch: (patch: Partial<OnboardingAnswers>) => void;
  readonly next: () => void;
  /** The profile the answers so far produce (or the saved profile when resuming at the paywall). */
  readonly profile: BurnProfile;
  readonly money: (amount: number) => string;
  readonly locale: string;
  readonly platform: typeof Platform.OS;
  readonly analytics: AnalyticsTracker;
  /** The ReclaimEvent stamped by the live swap on S22, if it has happened. */
  readonly firstEvent: ReclaimEvent | null;
  readonly setFirstEvent: (event: ReclaimEvent) => void;
  readonly paywall: PaywallController;
  /** S27 close and S28 decline. */
  readonly togglePaywallExit: () => void;
}
