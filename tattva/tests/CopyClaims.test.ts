import test from "node:test";
import assert from "node:assert/strict";

import { LegalCopy } from "../src/core/copy/LegalCopy.ts";
import { OnboardingCopy, OnboardingDetailCopy } from "../src/core/copy/OnboardingCopy.ts";
import { PaywallCopy } from "../src/core/copy/PaywallCopy.ts";
import { ShieldCopy } from "../src/core/copy/ShieldCopy.ts";
import { FALLBACK_CATALOG } from "../src/services/commerce/StorePricingPort.ts";

test("every trial length in the copy is the one the store sells", () => {
  const days = FALLBACK_CATALOG.annualTrial.trialDays;
  for (const line of [OnboardingCopy.S25.headline, OnboardingCopy.S27.headline, PaywallCopy.step3HeadlineForPlan("annual")]) {
    assert.match(line, new RegExp(`\\b${days}[- ]days?\\b`), line);
    assert.doesNotMatch(line, /week/i);
  }
});

test("onboarding promises only what the app does", () => {
  // Android has a Home Screen widget only, and exactly three feeds to lock.
  assert.doesNotMatch(OnboardingDetailCopy.s20AndroidHeadline, /lock screen/i);
  assert.doesNotMatch(OnboardingCopy.S18.headline, /\d/);
  // Trigger windows time reminders. They do not switch the Shield on.
  assert.doesNotMatch(OnboardingCopy.S07.subhead, /shield/i);
  assert.doesNotMatch(OnboardingCopy.S26.subhead, /one tap/i);
  // Cloud providers depend on the build, so the promise names none of them.
  for (const line of [OnboardingCopy.S23.subhead, ...OnboardingDetailCopy.s23Points]) {
    assert.doesNotMatch(line, /icloud|google drive/i);
  }
  assert.ok(LegalCopy.privacy.some((p) => p.includes("where this version of the app offers it")));
});

test("the block screen states the past burn, not savings nobody has made yet", () => {
  assert.doesNotMatch(ShieldCopy.iosShieldOverlayBody("$2,080"), /reclaiming/i);
});

test("a tap is promised to start a swap, never to log one", () => {
  const lines = [
    OnboardingCopy.S20.headline,
    OnboardingCopy.S20.subhead,
    OnboardingDetailCopy.s20AndroidHeadline,
    OnboardingDetailCopy.s20WidgetButton("15-Min Walk"),
  ];
  for (const line of lines) assert.doesNotMatch(line, /\blog(s|ged)?\b/i, line);
  assert.match(OnboardingCopy.S20.headline, /^Start a habit swap/);
  assert.match(OnboardingDetailCopy.s20AndroidHeadline, /^Start a habit swap/);
});
