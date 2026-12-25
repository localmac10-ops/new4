import type { ForkType, ReclaimEventType } from "../../core/math/types.ts";
import type { OnboardingStepId } from "../../core/copy/OnboardingCopy.ts";
import type { PlacementKey, SkuKey } from "../commerce/StorePricingPort.ts";

/**
 * Every event the app may send, exhaustively. There is deliberately no free-form
 * property bag: no names, ages, amounts, habit titles or Accessibility data can
 * be attached because no event type has a field for them.
 */
export type AnalyticsEvent =
  | { readonly name: "onboarding_step_viewed"; readonly step: OnboardingStepId }
  | { readonly name: "onboarding_fork_selected"; readonly fork: ForkType }
  | { readonly name: "onboarding_attribution"; readonly source: string }
  | { readonly name: "onboarding_completed" }
  | { readonly name: "shield_permission"; readonly result: "agreed" | "skipped" | "approved" | "denied" }
  | { readonly name: "notification_permission"; readonly granted: boolean }
  | { readonly name: "paywall_plan_selected"; readonly plan: "annual" | "monthly" | "lifetime" }
  | { readonly name: "purchase_result"; readonly sku: SkuKey; readonly outcome: string }
  | { readonly name: "gate_hit"; readonly placement: PlacementKey }
  | { readonly name: "reclaim_logged"; readonly eventType: ReclaimEventType; readonly dailyCapHit: boolean }
  | { readonly name: "shield_repair_tapped" }
  | { readonly name: "backup_exported"; readonly target: "file" | "cloud" }
  | { readonly name: "backup_restored"; readonly target: "file" | "cloud" }
  | { readonly name: "erase_all_data" };

export interface AnalyticsTracker {
  track(event: AnalyticsEvent): void;
}

const NOOP_TRACKER: AnalyticsTracker = { track: () => undefined };

export function createAnalyticsTracker(): AnalyticsTracker {
  const token = process.env.EXPO_PUBLIC_MIXPANEL_TOKEN;
  if (token === undefined || token === "") return NOOP_TRACKER;

  // Required lazily so keyless builds and the web preview never load the SDK.
  const { Mixpanel } = require("mixpanel-react-native") as typeof import("mixpanel-react-native");
  const mixpanel = new Mixpanel(token, false);
  const ready = mixpanel.init().catch(() => undefined);

  return {
    track(event) {
      const { name, ...properties } = event;
      void ready.then(() => mixpanel.track(name, properties));
    },
  };
}
