import { REQUIRED_HABIT_COUNT, type HabitId } from "../../core/copy/HabitCatalog.ts";
import { viceLabel } from "../../core/copy/LedgerCopy.ts";
import type {
  AttributionSource,
  OnboardingStepId,
  Symptom,
  TriggerWindow,
} from "../../core/copy/OnboardingCopy.ts";
import { currencyDefaults } from "../../core/math/CurrencyDefaults.ts";
import { DEFAULT_DAILY_USES } from "../../core/math/LedgerCalculator.ts";
import type { BurnProfile, ForkType, NicotineProduct } from "../../core/math/types.ts";
import { DEFAULT_SETTINGS, type FeedRules } from "../../services/storage/StoreTypes.ts";

/** S01..S28 in presentation order. S28 is reached only by leaving the paywall. */
export const ONBOARDING_STEPS = [
  "S01", "S02", "S03", "S04", "S05", "S06", "S07",
  "S08", "S09", "S10", "S11", "S12", "S13", "S14",
  "S15", "S16", "S17", "S18", "S19", "S20", "S21",
  "S22", "S23", "S24", "S25", "S26", "S27", "S28",
] as const satisfies readonly OnboardingStepId[];

export const FIRST_STEP: OnboardingStepId = "S01";
export const MIN_AGE = 13;
export const MAX_AGE = 90;

export interface OnboardingAnswers {
  readonly forkType: ForkType | null;
  readonly nicotineProduct: NicotineProduct | null;
  readonly attribution: AttributionSource | null;
  readonly dailyScrollHours: number;
  readonly weeklyCashSpend: number;
  readonly dailyUses: number;
  readonly triggerWindows: readonly TriggerWindow[];
  readonly triedWillpower: boolean | null;
  readonly age: number;
  readonly firstName: string;
  readonly symptoms: readonly Symptom[];
  readonly habitIds: readonly HabitId[];
  /** Answer to the Shield permission prime. Null until S17 is answered. */
  readonly shieldChoice: "agreed" | "skipped" | null;
  /** Android feed toggles chosen on S18. */
  readonly feedRules: FeedRules;
  readonly pledgeSigned: boolean;
}

export function initialAnswers(currencyCode: string): OnboardingAnswers {
  return {
    forkType: null,
    nicotineProduct: null,
    attribution: null,
    dailyScrollHours: 3,
    weeklyCashSpend: currencyDefaults(currencyCode).defaultWeeklySpend,
    dailyUses: DEFAULT_DAILY_USES,
    triggerWindows: [],
    triedWillpower: null,
    age: 25,
    firstName: "",
    symptoms: [],
    habitIds: [],
    shieldChoice: null,
    feedRules: DEFAULT_SETTINGS.feedRules,
    pledgeSigned: false,
  };
}

/** Fork branching from the PDR table: S05 and S11 are scroll-only, S06 is spend-only. */
export function isStepIncluded(step: OnboardingStepId, fork: ForkType | null): boolean {
  switch (step) {
    case "S05":
    case "S11":
      return fork !== "nicotine";
    case "S06":
      return fork !== "reels";
    default:
      return true;
  }
}

/** The step after `step` on the main path, or "complete" once the paywall is passed. */
export function nextStep(step: OnboardingStepId, fork: ForkType | null): OnboardingStepId | "complete" {
  if (step === "S27" || step === "S28") return "complete";
  const index = ONBOARDING_STEPS.indexOf(step);
  for (let i = index + 1; i < ONBOARDING_STEPS.length; i += 1) {
    const candidate = ONBOARDING_STEPS[i];
    if (candidate !== undefined && isStepIncluded(candidate, fork)) return candidate;
  }
  return "complete";
}

/** Null when there is nothing to go back to (first screen, the loader's successor, or the hard paywall). */
export function previousStep(step: OnboardingStepId, fork: ForkType | null): OnboardingStepId | null {
  // S13 follows an automatic loader; S25 starts the hard paywall. Neither goes back.
  if (step === "S13" || step === "S25" || step === "S28") return null;
  const index = ONBOARDING_STEPS.indexOf(step);
  for (let i = index - 1; i >= 0; i -= 1) {
    const candidate = ONBOARDING_STEPS[i];
    if (candidate !== undefined && isStepIncluded(candidate, fork)) return candidate;
  }
  return null;
}

/** Closing the plan picker triggers the one-time exit offer; declining it returns to the plans. */
export function paywallExitStep(step: OnboardingStepId): OnboardingStepId | null {
  if (step === "S27") return "S28";
  if (step === "S28") return "S27";
  return null;
}

export function canContinue(step: OnboardingStepId, answers: OnboardingAnswers): boolean {
  switch (step) {
    case "S03":
      return answers.forkType === "reels" || (answers.forkType !== null && answers.nicotineProduct !== null);
    case "S04":
      return answers.attribution !== null;
    case "S05":
      return answers.dailyScrollHours > 0;
    case "S06":
      return answers.weeklyCashSpend > 0;
    case "S07":
      return answers.triggerWindows.length > 0;
    case "S08":
      return answers.triedWillpower !== null;
    case "S09":
      return answers.age >= MIN_AGE && answers.age <= MAX_AGE;
    case "S10":
      return answers.symptoms.length > 0;
    case "S15":
      return answers.habitIds.length === REQUIRED_HABIT_COUNT;
    case "S24":
      return answers.pledgeSigned;
    default:
      return true;
  }
}

/** 0..1 across the pre-paywall questions. The paywall screens show no progress bar. */
export function progressFraction(step: OnboardingStepId, fork: ForkType | null): number {
  const path = ONBOARDING_STEPS.filter((s) => s < "S25" && isStepIncluded(s, fork));
  const index = path.indexOf(step);
  if (index < 0) return 1;
  return (index + 1) / path.length;
}

export function toggleMember<T>(list: readonly T[], item: T): readonly T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

/** Toggle a habit, never exceeding the required count. */
export function toggleHabit(habitIds: readonly HabitId[], id: HabitId): readonly HabitId[] {
  if (habitIds.includes(id)) return habitIds.filter((x) => x !== id);
  return habitIds.length >= REQUIRED_HABIT_COUNT ? habitIds : [...habitIds, id];
}

export function buildBurnProfile(
  answers: OnboardingAnswers,
  currencyCode: string,
  profileId: string,
): BurnProfile {
  const fork: ForkType = answers.forkType ?? "both";
  const nicotineProduct = fork === "reels" ? null : (answers.nicotineProduct ?? "vapes");
  return {
    id: profileId,
    firstName: answers.firstName.trim(),
    age: answers.age,
    forkType: fork,
    nicotineProduct,
    primaryViceLabel: viceLabel(fork, nicotineProduct),
    currencyCode,
    dailyScrollHours: fork === "nicotine" ? 0 : answers.dailyScrollHours,
    weeklyCashSpend: fork === "reels" ? 0 : answers.weeklyCashSpend,
    hourlyTimeValue: currencyDefaults(currencyCode).hourlyTimeValue,
    baselineDailyUnits: fork === "reels" ? 0 : answers.dailyUses,
    targetQuitWeeks: 8,
  };
}
