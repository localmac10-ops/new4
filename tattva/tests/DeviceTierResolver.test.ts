import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyBaseDeviceTier,
  initialTierState,
  resolveTierWithHysteresis,
  type DeviceCapabilitySnapshot,
} from "../src/core/motion/DeviceTierResolver.ts";
import { MotionTokens, resolveMotionSpec, springDampingCoefficient } from "../src/core/motion/MotionSpecs.ts";
import { isFeatureEnabled } from "../src/core/flags/FeatureFlags.ts";

const budgetAndroid: DeviceCapabilitySnapshot = {
  platform: "android",
  isLowRamDevice: true,
  androidMediaPerformanceClass: 0,
  maxRefreshRateHz: 60,
  thermalState: "nominal",
  lowPowerModeEnabled: false,
  prefersReducedResourceUsage: false,
  reduceMotionEnabled: false,
  reduceTransparencyEnabled: false,
};

const flagshipIos: DeviceCapabilitySnapshot = {
  platform: "ios",
  isLowRamDevice: false,
  androidMediaPerformanceClass: 0,
  maxRefreshRateHz: 120,
  thermalState: "nominal",
  lowPowerModeEnabled: false,
  prefersReducedResourceUsage: false,
  reduceMotionEnabled: false,
  reduceTransparencyEnabled: false,
};

test("classifies budget Android as Tier 0 and flagship 120Hz iOS as Tier 2", () => {
  assert.equal(classifyBaseDeviceTier(budgetAndroid), 0);
  assert.equal(classifyBaseDeviceTier(flagshipIos), 2);
  assert.equal(isFeatureEnabled("holographicFoilShader", 0), false);
  assert.equal(isFeatureEnabled("holographicFoilShader", 2), true);
  assert.equal(isFeatureEnabled("v4RealMoneyAutoSweep", 2), false);
});

test("thermal drop downgrades immediately and never upgrades again in the session", () => {
  const initial = initialTierState(flagshipIos);
  assert.equal(initial.tier, 2);

  const hot = resolveTierWithHysteresis(initial, { ...flagshipIos, thermalState: "serious" }, 10_000);
  assert.equal(hot.tier, 0);
  assert.equal(hot.thermalDropThisSession, true);

  // Cool again long after the cooldown: still locked for this session.
  const later = resolveTierWithHysteresis(hot, flagshipIos, 10 * 60_000);
  assert.equal(later.tier, 0);

  // A "fair" thermal step from Tier 2 to Tier 1 also counts as a thermal drop.
  const warm = resolveTierWithHysteresis(initial, { ...flagshipIos, thermalState: "fair" }, 5_000);
  assert.equal(warm.tier, 1);
  assert.equal(resolveTierWithHysteresis(warm, flagshipIos, 10 * 60_000).tier, 1);
});

test("battery pressure downgrades immediately and recovers after the 45s cooldown", () => {
  const initial = initialTierState(flagshipIos);
  const saving = resolveTierWithHysteresis(initial, { ...flagshipIos, lowPowerModeEnabled: true }, 10_000);
  assert.equal(saving.tier, 0);
  assert.equal(saving.thermalDropThisSession, false);

  // 20s later: pressure gone, still held by hysteresis.
  assert.equal(resolveTierWithHysteresis(saving, flagshipIos, 30_000).tier, 0);
  // 50s later: cooldown passed.
  assert.equal(resolveTierWithHysteresis(saving, flagshipIos, 60_000).tier, 2);
  // No change keeps the same state object.
  assert.equal(resolveTierWithHysteresis(initial, flagshipIos, 1), initial);
});

test("classifies Android by media performance class and thermal state", () => {
  const android = { ...budgetAndroid, isLowRamDevice: false };
  assert.equal(classifyBaseDeviceTier({ ...android, androidMediaPerformanceClass: 30 }), 0);
  assert.equal(classifyBaseDeviceTier({ ...android, androidMediaPerformanceClass: 33 }), 1);
  assert.equal(classifyBaseDeviceTier({ ...android, androidMediaPerformanceClass: 34 }), 2);
  assert.equal(
    classifyBaseDeviceTier({ ...android, androidMediaPerformanceClass: 34, thermalState: "fair" }),
    1,
  );
  assert.equal(classifyBaseDeviceTier({ ...flagshipIos, maxRefreshRateHz: 60 }), 1);
});

test("resolves reduced motion and Tier 0 composite fallbacks accurately", () => {
  assert.deepEqual(resolveMotionSpec("celebration", 0, false), MotionTokens.tattvaTier0Composite);
  assert.deepEqual(resolveMotionSpec("snappy", 2, true), MotionTokens.tattvaReduced);
  assert.deepEqual(resolveMotionSpec("snappy", 2, false), MotionTokens.tattvaSnappy);
});

test("converts damping ratio to the physical damping coefficient", () => {
  // Critically damped snappy spring: 2 * 1.0 * sqrt(1500 * 1)
  assert.equal(springDampingCoefficient(MotionTokens.tattvaSnappy), 2 * Math.sqrt(1500));
  assert.ok(Math.abs(springDampingCoefficient(MotionTokens.tattvaCelebration) - 20.785) < 0.001);
  assert.deepEqual(resolveMotionSpec("gentle", 1, false), MotionTokens.tattvaGentle);
  assert.deepEqual(resolveMotionSpec("celebration", 2, false), MotionTokens.tattvaCelebration);
});
