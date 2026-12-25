import test from "node:test";
import assert from "node:assert/strict";

import { OnboardingCopy } from "../src/core/copy/OnboardingCopy.ts";
import { calculateAnnualCashBurn } from "../src/core/math/LedgerCalculator.ts";
import {
  buildBurnProfile,
  canContinue,
  FIRST_STEP,
  initialAnswers,
  isStepIncluded,
  nextStep,
  ONBOARDING_STEPS,
  paywallExitStep,
  previousStep,
  progressFraction,
  toggleHabit,
  toggleMember,
  type OnboardingAnswers,
} from "../src/features/onboarding/OnboardingStep.ts";
import type { OnboardingStepId } from "../src/core/copy/OnboardingCopy.ts";
import type { ForkType } from "../src/core/math/types.ts";

function walk(fork: ForkType): OnboardingStepId[] {
  const path: OnboardingStepId[] = [FIRST_STEP];
  for (;;) {
    const next = nextStep(path[path.length - 1]!, fork);
    if (next === "complete") return path;
    path.push(next);
  }
}

test("there are exactly 28 steps and every one has hardcoded copy", () => {
  assert.equal(ONBOARDING_STEPS.length, 28);
  assert.deepEqual([...ONBOARDING_STEPS].sort(), Object.keys(OnboardingCopy).sort());
});

test("fork branching skips the right screens and never reaches S28 on the main path", () => {
  const both = walk("both");
  assert.equal(both.length, 27);
  assert.equal(both.at(-1), "S27");

  const reels = walk("reels");
  assert.equal(reels.includes("S06"), false);
  assert.equal(reels.includes("S05") && reels.includes("S11"), true);

  const nicotine = walk("nicotine");
  assert.equal(nicotine.includes("S05") || nicotine.includes("S11"), false);
  assert.equal(nicotine.includes("S06"), true);
  assert.equal(isStepIncluded("S05", null), true);
});

test("back navigation mirrors the fork and stops at the loader and paywall boundaries", () => {
  assert.equal(previousStep("S01", null), null);
  assert.equal(previousStep("S07", "reels"), "S05");
  assert.equal(previousStep("S07", "nicotine"), "S06");
  assert.equal(previousStep("S12", "nicotine"), "S10");
  assert.equal(previousStep("S13", "both"), null);
  assert.equal(previousStep("S25", "both"), null);
  assert.equal(previousStep("S26", "both"), "S25");
  assert.equal(previousStep("S28", "both"), null);
});

test("paywall exit shows the offer once and declining returns to the plans", () => {
  assert.equal(paywallExitStep("S27"), "S28");
  assert.equal(paywallExitStep("S28"), "S27");
  assert.equal(paywallExitStep("S25"), null);
  assert.equal(nextStep("S28", "both"), "complete");
});

test("validation gates the steps that need an answer", () => {
  const blank = initialAnswers("USD");
  for (const step of ["S03", "S04", "S07", "S08", "S10", "S15", "S24"] as const) {
    assert.equal(canContinue(step, blank), false, step);
  }
  for (const step of ["S01", "S05", "S06", "S09", "S12", "S27"] as const) {
    assert.equal(canContinue(step, blank), true, step);
  }
  const filled: OnboardingAnswers = {
    ...blank,
    forkType: "both",
    nicotineProduct: "cigarettes",
    attribution: "tiktok",
    triggerWindows: ["stress"],
    triedWillpower: true,
    symptoms: ["brain_fog"],
    habitIds: ["walk_15", "cold_water", "read_5"],
    pledgeSigned: true,
  };
  for (const step of ONBOARDING_STEPS) assert.equal(canContinue(step, filled), true, step);
  // Nicotine users also say what they use. Reels-only users are never asked.
  assert.equal(canContinue("S03", { ...filled, nicotineProduct: null }), false);
  assert.equal(canContinue("S03", { ...blank, forkType: "reels" }), true);
  assert.equal(canContinue("S09", { ...filled, age: 12 }), false);
  assert.equal(canContinue("S06", { ...filled, weeklyCashSpend: 0 }), false);
  assert.equal(canContinue("S05", { ...filled, dailyScrollHours: 0 }), false);
});

test("progress rises monotonically to 1 at the last question", () => {
  let last = 0;
  for (const step of walk("reels").filter((s) => s < "S25")) {
    const p = progressFraction(step, "reels");
    assert.ok(p > last);
    last = p;
  }
  assert.equal(last, 1);
  assert.equal(progressFraction("S27", "reels"), 1);
});

test("toggles respect the three-habit limit", () => {
  assert.deepEqual(toggleMember(["a"], "b"), ["a", "b"]);
  assert.deepEqual(toggleMember(["a", "b"], "a"), ["b"]);
  const three = ["walk_15", "cold_water", "read_5"] as const;
  assert.deepEqual(toggleHabit(three, "pushups_20"), three);
  assert.deepEqual(toggleHabit(three, "cold_water"), ["walk_15", "read_5"]);
  assert.deepEqual(toggleHabit([], "walk_15"), ["walk_15"]);
});

test("the Ledger names what the user really burns money on", () => {
  const label = (forkType: "nicotine" | "both", nicotineProduct: "cigarettes" | "vapes" | "pouches") =>
    buildBurnProfile({ ...initialAnswers("USD"), forkType, nicotineProduct }, "USD", "p1").primaryViceLabel;
  assert.equal(label("nicotine", "cigarettes"), "smoking");
  assert.equal(label("nicotine", "vapes"), "vaping");
  assert.equal(label("nicotine", "pouches"), "nicotine pouches");
  assert.equal(label("both", "cigarettes"), "smoking & scrolling");
});

test("builds the burn profile per fork", () => {
  const base: OnboardingAnswers = {
    ...initialAnswers("USD"),
    dailyScrollHours: 2,
    weeklyCashSpend: 46.35,
    dailyUses: 14,
    triggerWindows: ["stress", "before_bed"],
    firstName: "  Aarav ",
  };
  const both = buildBurnProfile({ ...base, forkType: "both" }, "USD", "p1");
  assert.equal(both.firstName, "Aarav");
  assert.equal(both.baselineDailyUnits, 14);
  assert.equal(calculateAnnualCashBurn(both), 2410.2);

  // Reels-only: no cash spend, so the burn is focus value at the currency's hourly default.
  const reels = buildBurnProfile({ ...base, forkType: "reels" }, "USD", "p1");
  assert.equal(reels.weeklyCashSpend, 0);
  assert.equal(reels.baselineDailyUnits, 0);
  assert.equal(calculateAnnualCashBurn(reels), 2 * 365 * 15);
  assert.equal(reels.primaryViceLabel, "Reels & Shorts");

  assert.equal(reels.nicotineProduct, null);
  // Picking a product and then switching to reels-only leaves no trace of it.
  assert.equal(buildBurnProfile({ ...base, forkType: "reels", nicotineProduct: "pouches" }, "USD", "p1").nicotineProduct, null);

  const nicotine = buildBurnProfile({ ...base, forkType: "nicotine", triggerWindows: [] }, "INR", "p1");
  assert.equal(nicotine.dailyScrollHours, 0);
  assert.equal(nicotine.hourlyTimeValue, 250);
  assert.equal(buildBurnProfile(base, "USD", "p1").forkType, "both");
});
