import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAvoidedUnitsSavings,
  generateTaperPlan,
} from "../src/core/math/TaperPlanner.ts";

test("generates linear step-down taper reaching 0 on final week", () => {
  const plan = generateTaperPlan(16, 4);
  assert.equal(plan.weeks.length, 4);
  assert.equal(plan.weeks[0]?.dailyAllowance, 12);
  assert.equal(plan.weeks[1]?.dailyAllowance, 8);
  assert.equal(plan.weeks[2]?.dailyAllowance, 4);
  assert.equal(plan.weeks[3]?.dailyAllowance, 0);
  assert.equal(plan.weeks[3]?.avoidedUnitsPerDay, 16);
});

test("computes avoided unit savings without negative drift", () => {
  assert.equal(calculateAvoidedUnitsSavings(10, 4, 0.75), 4.5);
  assert.equal(calculateAvoidedUnitsSavings(10, 14, 0.75), 0);
});

test("clamps negative baselines and supports 8 and 12 week plans", () => {
  assert.equal(generateTaperPlan(-3, 8).baselineDailyUnits, 0);
  const plan = generateTaperPlan(10, 12);
  assert.equal(plan.weeks.length, 12);
  assert.equal(plan.weeks[5]?.dailyAllowance, 5);
  assert.equal(plan.weeks[11]?.dailyAllowance, 0);
});
