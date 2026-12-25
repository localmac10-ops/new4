import test from "node:test";
import assert from "node:assert/strict";
import {
  buildReclaimReceiptCopy,
  calculateAnnualCashBurn,
  calculateAnnualHoursLost,
  calculateCashUnit,
  calculateDailyCashCap,
  calculateLedgerSummary,
  calculateLifetimeYearsLost,
  createReclaimEvent,
  formatCurrency,
  projectSavings,
  startOfLocalDayMs,
  sumCashSavedBetween,
} from "../src/core/math/LedgerCalculator.ts";
import { currencyDefaults } from "../src/core/math/CurrencyDefaults.ts";
import type { BurnProfile, ReclaimEvent } from "../src/core/math/types.ts";

const vapeAndReelsProfile: BurnProfile = {
  id: "p1",
  firstName: "Aarav",
  age: 24,
  forkType: "both",
  primaryViceLabel: "vaping",
  currencyCode: "USD",
  dailyScrollHours: 4,
  weeklyCashSpend: 46.35, // ~$2,410.20/yr
  hourlyTimeValue: 20,
  baselineDailyTriggers: 2,
  baselineDailyUnits: 12,
  targetQuitWeeks: 8,
};

test("calculates annual cash burn from weekly vice spend", () => {
  assert.equal(calculateAnnualCashBurn(vapeAndReelsProfile), 2410.2);
});

test("falls back to focus-value burn for reels-only $0 spend users", () => {
  const reelsOnly: BurnProfile = {
    ...vapeAndReelsProfile,
    forkType: "reels",
    primaryViceLabel: "Reels",
    weeklyCashSpend: 0,
    dailyScrollHours: 2,
    hourlyTimeValue: 15,
  };
  assert.equal(calculateAnnualCashBurn(reelsOnly), 10950);
});

test("calculates lifetime years lost accurately", () => {
  // 4 hrs/day * 365 * (80 - 24) / 8760 = 9.333 -> 9.3 years
  assert.equal(calculateLifetimeYearsLost(4, 24), 9.3);
});

test("creates reclaim event with exact Saved Against Burned Cash contrast copy & enforces daily cap", () => {
  const e1 = createReclaimEvent({
    id: "e1",
    timestampMs: 1_700_000_000_000,
    eventType: "habit_swap",
    habitTitle: "15-Min Walk",
    minutesReclaimed: 15,
    profile: vapeAndReelsProfile,
    cashAlreadyCreditedToday: 0,
  });

  // Daily burn = 2410.2 / 365 = 6.603; 2 triggers -> $3.30 per swap
  assert.equal(e1.cashSaved, 3.3);
  assert.equal(e1.dailyCapHit, false);

  const copy = buildReclaimReceiptCopy(e1, "USD");
  assert.equal(copy.badge, "+$3.30 SAVED");
  assert.equal(copy.minutesBadge, "+15 MIN RECLAIMED");
  assert.equal(
    copy.contrastLine,
    "Saved against the $2,410/yr you were burning on vaping",
  );

  // Daily cap = 6.603 * 1.25 = $8.25 -> after $7.50 credited, only $0.75 remains
  const capped = createReclaimEvent({
    id: "e2",
    timestampMs: 1_700_000_100_000,
    eventType: "urge_beat",
    habitTitle: "2-Min Breathing",
    minutesReclaimed: 2,
    profile: vapeAndReelsProfile,
    cashAlreadyCreditedToday: 7.5,
  });
  assert.equal(capped.cashSaved, 0.75);
  assert.equal(capped.dailyCapHit, true);

  const summary = calculateLedgerSummary(vapeAndReelsProfile, [e1, capped]);
  assert.equal(summary.totalCashSaved, 4.05);
  assert.equal(summary.totalMinutesReclaimed, 17);
});

test("per-swap unit clamps to 0.50–25.00 and scales the clamp for non-USD currencies", () => {
  const heavy: BurnProfile = { ...vapeAndReelsProfile, weeklyCashSpend: 700, baselineDailyTriggers: 0 };
  assert.equal(calculateCashUnit(heavy), 25);
  const light: BurnProfile = { ...vapeAndReelsProfile, weeklyCashSpend: 1, baselineDailyTriggers: 5 };
  assert.equal(calculateCashUnit(light), 0.5);

  // ₹4,000/week: daily burn ≈ ₹569.86, 2 triggers ≈ ₹284.93, inside the ₹25–₹1,250 clamp.
  const inr: BurnProfile = { ...vapeAndReelsProfile, currencyCode: "INR", weeklyCashSpend: 4000 };
  assert.equal(Math.round(calculateCashUnit(inr) * 100) / 100, 284.93);
  assert.equal(currencyDefaults("XXX").creditClampScale, 1);
});

test("sums cash inside a local day and finds the local day start", () => {
  const day = 86_400_000;
  // 2023-11-15T02:00Z is 07:30 local at UTC+5:30, so the local day started at 18:30Z the day before.
  const now = Date.UTC(2023, 10, 15, 2, 0, 0);
  const start = startOfLocalDayMs(now, 330);
  assert.equal(start, Date.UTC(2023, 10, 14, 18, 30, 0));

  const mk = (id: string, timestampMs: number): ReclaimEvent => ({
    id,
    timestampMs,
    eventType: "habit_swap",
    habitTitle: "Cold Water",
    cashSaved: 1.1,
    minutesReclaimed: 2,
    againstAnnualBurnSnapshot: 2410.2,
    againstViceLabelSnapshot: "vaping",
    dailyCapHit: false,
  });
  const events = [mk("a", start - 1), mk("b", start), mk("c", start + day - 1), mk("d", start + day)];
  assert.equal(sumCashSavedBetween(events, start, start + day), 2.2);
});

test("projects savings bounded by the daily cap", () => {
  // unit 3.30, cap 8.25: 2 swaps/day = 6.60/day; 5 swaps/day is capped at 8.25/day.
  assert.equal(projectSavings(vapeAndReelsProfile, 2, 30), 198);
  assert.equal(projectSavings(vapeAndReelsProfile, 5, 30), 247.5);
  assert.equal(projectSavings(vapeAndReelsProfile, -1, 30), 0);
  assert.equal(calculateDailyCashCap(vapeAndReelsProfile), 8.25);
});

test("summary handles zero burn, hours lost, and currency fallback", () => {
  const zero: BurnProfile = { ...vapeAndReelsProfile, weeklyCashSpend: 0, dailyScrollHours: 0 };
  const summary = calculateLedgerSummary(zero, []);
  assert.equal(summary.annualCashBurn, 0);
  assert.equal(summary.debtPaybackRatio, 0);
  assert.equal(calculateAnnualHoursLost(2), 730);
  // Remaining-years floor of 10 for users aged 70+.
  assert.equal(calculateLifetimeYearsLost(2, 78), 0.8);
  assert.equal(formatCurrency(2410.2, "USD"), "$2,410");
  assert.equal(formatCurrency(8.5, "USD"), "$8.50");
  // An invalid ISO code makes Intl throw; the fallback still renders a number.
  assert.equal(formatCurrency(8.5, "not-a-code"), "$8.50");
  const full = calculateLedgerSummary(vapeAndReelsProfile, []);
  assert.equal(full.debtPaybackRatio, 0);
});
