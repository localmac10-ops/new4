import test from "node:test";
import assert from "node:assert/strict";
import { currencyDefaults } from "../src/core/math/CurrencyDefaults.ts";
import {
  buildReclaimReceiptCopy,
  calculateAnnualCashBurn,
  calculateAnnualHoursLost,
  calculateDailyCashCap,
  calculateLedgerSummary,
  calculateLifetimeYearsLost,
  calculateSwapCash,
  calculateUnspentCash,
  createReclaimEvent,
  DEFAULT_DAILY_USES,
  formatCurrency,
  localDayKey,
  projectSavings,
  startOfLocalDayMs,
  sumCashSavedBetween,
  tracksUse,
  usualDailyUses,
} from "../src/core/math/LedgerCalculator.ts";
import type { BurnProfile, ReclaimEvent } from "../src/core/math/types.ts";

const smokerAndReels: BurnProfile = {
  id: "p1",
  firstName: "Aarav",
  age: 24,
  forkType: "both",
  nicotineProduct: "vapes",
  primaryViceLabel: "vaping",
  currencyCode: "USD",
  dailyScrollHours: 4,
  weeklyCashSpend: 46.35, // ~$2,410.20/yr
  hourlyTimeValue: 20,
  baselineDailyUnits: 12,
  targetQuitWeeks: 8,
};

test("calculates annual cash burn from weekly vice spend", () => {
  assert.equal(calculateAnnualCashBurn(smokerAndReels), 2410.2);
});

test("falls back to focus-value burn for reels-only $0 spend users", () => {
  const reelsOnly: BurnProfile = {
    ...smokerAndReels,
    forkType: "reels",
    nicotineProduct: null,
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

const reelsProfile: BurnProfile = {
  ...smokerAndReels,
  forkType: "reels",
  nicotineProduct: null,
  primaryViceLabel: "Reels",
  weeklyCashSpend: 0,
  baselineDailyUnits: 0,
  hourlyTimeValue: 15,
};

const swap = (id: string, timestampMs: number, cashSaved: number): ReclaimEvent => ({
  id,
  timestampMs,
  eventType: "habit_swap",
  habitTitle: "Cold Water",
  cashSaved,
  minutesReclaimed: 2,
  againstAnnualBurnSnapshot: 2410.2,
  againstViceLabelSnapshot: "vaping",
  dailyCapHit: false,
});

test("a currency without its own row uses the USD-like numbers", () => {
  assert.equal(currencyDefaults("XXX").hourlyTimeValue, 15);
  assert.equal(currencyDefaults("INR").hourlyTimeValue, 250);
});

test("a swap is worth one use, not a share of the trigger moments ticked in onboarding", () => {
  // Daily burn 2410.2 / 365 = 6.603, at 12 uses a day = 0.55 each. The habit's length does not matter.
  assert.equal(calculateSwapCash(smokerAndReels, 2).toFixed(2), "0.55");
  assert.equal(calculateSwapCash(smokerAndReels, 25), calculateSwapCash(smokerAndReels, 2));
  // A cheap habit stays cheap: there is no minimum credit.
  assert.equal(calculateSwapCash({ ...smokerAndReels, weeklyCashSpend: 7 }, 2).toFixed(2), "0.08");
  // Profiles saved before the daily count was asked for fall back to the default count.
  assert.equal(usualDailyUses({ ...smokerAndReels, baselineDailyUnits: 0 }), DEFAULT_DAILY_USES);
});

test("reels-only swaps are worth the minutes they took back", () => {
  assert.equal(calculateSwapCash(reelsProfile, 15), 3.75);
  assert.equal(calculateSwapCash(reelsProfile, 2), 0.5);
  assert.equal(tracksUse(reelsProfile), false);
  assert.equal(tracksUse(smokerAndReels), true);
});

test("a receipt shows what is left to save today and carries the contrast copy", () => {
  const log = (unitsUsedToday: number, cashAlreadyCreditedToday: number) =>
    createReclaimEvent({
      id: "e1",
      timestampMs: 1_700_000_000_000,
      eventType: "habit_swap",
      habitTitle: "15-Min Walk",
      minutesReclaimed: 15,
      profile: smokerAndReels,
      cashAlreadyCreditedToday,
      unitsUsedToday,
    });
  const first = log(0, 0);
  assert.equal(first.cashSaved, 0.55);
  assert.equal(first.dailyCapHit, false);
  const copy = buildReclaimReceiptCopy(first, "USD");
  assert.equal(copy.badge, "+$0.55 SAVED");
  assert.equal(copy.minutesBadge, "+15 MIN RECLAIMED");
  assert.equal(copy.contrastLine, "Saved against the $2,410/yr you were burning on vaping");

  // Never more than a normal day's spend.
  const nearCap = log(0, 6.5);
  assert.equal(nearCap.cashSaved, 0.1);
  assert.equal(nearCap.dailyCapHit, true);
  // The usual amount is already used up, so there is nothing left to save today.
  assert.equal(log(12, 0).cashSaved, 0);
  assert.equal(log(12, 0).minutesReclaimed, 15);
});

test("logged use reduces what a day saves, and going over the usual amount costs", () => {
  assert.equal(calculateUnspentCash(smokerAndReels, 0), 6.6);
  assert.equal(calculateUnspentCash(smokerAndReels, 6), 3.3);
  assert.equal(calculateUnspentCash(smokerAndReels, 12), 0);
  assert.equal(calculateUnspentCash(smokerAndReels, 18), -3.3);
});

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 20, 12);
const clock = { startDayKey: "2026-12-20", todayKey: "2026-12-23", utcOffsetMinutes: 0 };

test("the total comes from logged use on full days, never from days nobody answered for", () => {
  const total = (events: ReclaimEvent[], uses: { dayKey: string; unitsUsed: number }[]) =>
    calculateLedgerSummary(smokerAndReels, events, uses, clock).totalCashSaved;

  // Nothing logged is not the same as nothing used.
  assert.equal(total([], []), 0);
  // Quit completely on the 21st, half as much on the 22nd.
  assert.equal(total([], [{ dayKey: "2026-12-21", unitsUsed: 0 }]), 6.6);
  assert.equal(total([], [{ dayKey: "2026-12-21", unitsUsed: 0 }, { dayKey: "2026-12-22", unitsUsed: 6 }]), 9.9);
  // A heavy day takes money back out, and the total never goes below zero.
  assert.equal(total([], [{ dayKey: "2026-12-21", unitsUsed: 0 }, { dayKey: "2026-12-22", unitsUsed: 18 }]), 3.3);
  assert.equal(total([], [{ dayKey: "2026-12-22", unitsUsed: 30 }]), 0);
  // Swaps are not added on top of a day whose real use is known.
  assert.equal(total([swap("a", T0 + DAY, 0.55)], [{ dayKey: "2026-12-21", unitsUsed: 12 }]), 0);
});

test("the first part-day and today count swaps only, limited by what was used", () => {
  const today = (events: ReclaimEvent[], unitsUsed: number) =>
    calculateLedgerSummary(smokerAndReels, events, [{ dayKey: "2026-12-23", unitsUsed }], clock).cashSavedToday;
  const swaps = [swap("a", T0 + 3 * DAY, 0.55), swap("b", T0 + 3 * DAY + 1, 0.55)];
  assert.equal(today([], 0), 0);
  assert.equal(today(swaps, 0), 1.1);
  assert.equal(today(swaps, 11), 0.55);
  assert.equal(today(swaps, 12), 0);
  // The day of onboarding is not a full day, so logging one use does not credit the other eleven.
  const firstDay = calculateLedgerSummary(smokerAndReels, [], [{ dayKey: "2026-12-20", unitsUsed: 1 }], clock);
  assert.equal(firstDay.totalCashSaved, 0);
});

test("reels-only totals ignore use logs and stop at one day's burn", () => {
  const burn = calculateDailyCashCap(reelsProfile);
  const summary = calculateLedgerSummary(reelsProfile, [swap("a", T0, burn * 2)], [{ dayKey: "2026-12-21", unitsUsed: 0 }], clock);
  assert.equal(summary.totalCashSaved, burn);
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
  assert.equal(localDayKey(now, 330), "2023-11-15");
  const events = [mk("a", start - 1), mk("b", start), mk("c", start + day - 1), mk("d", start + day)];
  assert.equal(sumCashSavedBetween(events, start, start + day), 2.2);
});

test("projects savings bounded by one day's burn", () => {
  // Three swaps at 0.55 = 1.65 a day.
  assert.equal(projectSavings(smokerAndReels, [2, 15, 25], 30), 49.5);
  assert.equal(projectSavings({ ...smokerAndReels, baselineDailyUnits: 2 }, [2, 15, 25], 30), 198);
  assert.equal(projectSavings(reelsProfile, [2, 15, 25], 30), 315);
  assert.equal(projectSavings(smokerAndReels, [], 30), 0);
  assert.equal(calculateDailyCashCap(smokerAndReels), 6.6);
});

test("summary handles zero burn, hours lost, and currency fallback", () => {
  const zero: BurnProfile = { ...smokerAndReels, weeklyCashSpend: 0, dailyScrollHours: 0 };
  const summary = calculateLedgerSummary(zero, [], [], clock);
  assert.equal(summary.annualCashBurn, 0);
  assert.equal(summary.debtPaybackRatio, 0);
  assert.equal(calculateAnnualHoursLost(2), 730);
  // Remaining-years floor of 10 for users aged 70+.
  assert.equal(calculateLifetimeYearsLost(2, 78), 0.8);
  assert.equal(formatCurrency(2410.2, "USD"), "$2,410");
  assert.equal(formatCurrency(8.5, "USD"), "$8.50");
  // An invalid ISO code makes Intl throw; the fallback still renders a number.
  assert.equal(formatCurrency(8.5, "not-a-code"), "$8.50");
  const full = calculateLedgerSummary(smokerAndReels, [], [], clock);
  assert.equal(full.debtPaybackRatio, 0);
});
