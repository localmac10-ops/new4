import { LedgerCopy } from "../copy/LedgerCopy.ts";
import { currencyDefaults } from "./CurrencyDefaults.ts";
import type { BurnProfile, LedgerSummary, ReclaimEvent, ReclaimEventType } from "./types.ts";

const MIN_CASH_CREDIT = 0.5;
const MAX_CASH_CREDIT = 25.0;
const DAILY_CAP_MULTIPLIER = 1.25;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function calculateAnnualCashBurn(profile: BurnProfile): number {
  if (profile.weeklyCashSpend > 0) {
    return round2(profile.weeklyCashSpend * 52);
  }
  // Reels-only fallback: value reclaimed focus time at hourlyTimeValue
  const annualHours = Math.max(0, profile.dailyScrollHours) * 365;
  return round2(annualHours * Math.max(1, profile.hourlyTimeValue));
}

export function calculateAnnualHoursLost(dailyScrollHours: number): number {
  return round2(Math.max(0, dailyScrollHours) * 365);
}

export function calculateLifetimeYearsLost(dailyScrollHours: number, age: number): number {
  const remainingYears = Math.max(10, 80 - age);
  const annualHours = Math.max(0, dailyScrollHours) * 365;
  const years = (annualHours * remainingYears) / 8760;
  return Math.round(years * 10) / 10;
}

/** Cash credited for one swap before the daily cap: the daily burn split across the user's trigger moments. */
export function calculateCashUnit(profile: BurnProfile): number {
  const dailyBurnRate = calculateAnnualCashBurn(profile) / 365;
  const triggers = Math.max(1, profile.baselineDailyTriggers);
  const scale = currencyDefaults(profile.currencyCode).creditClampScale;
  return clamp(dailyBurnRate / triggers, MIN_CASH_CREDIT * scale, MAX_CASH_CREDIT * scale);
}

/** Most cash a single day can credit, so the ledger cannot be spammed past what was actually burned. */
export function calculateDailyCashCap(profile: BurnProfile): number {
  return round2((calculateAnnualCashBurn(profile) / 365) * DAILY_CAP_MULTIPLIER);
}

/** Cash credited by events inside [startMs, endMs). */
export function sumCashSavedBetween(
  events: readonly ReclaimEvent[],
  startMs: number,
  endMs: number,
): number {
  return round2(
    events.reduce(
      (acc, e) => (e.timestampMs >= startMs && e.timestampMs < endMs ? acc + e.cashSaved : acc),
      0,
    ),
  );
}

/** Start of the local calendar day containing nowMs, given the device's UTC offset. */
export function startOfLocalDayMs(nowMs: number, utcOffsetMinutes: number): number {
  const offsetMs = utcOffsetMinutes * 60_000;
  const dayMs = 86_400_000;
  return Math.floor((nowMs + offsetMs) / dayMs) * dayMs - offsetMs;
}

/** Projected savings if the user completes swapsPerDay swaps every day for the given number of days. */
export function projectSavings(profile: BurnProfile, swapsPerDay: number, days: number): number {
  const perDay = Math.min(
    Math.max(0, swapsPerDay) * round2(calculateCashUnit(profile)),
    calculateDailyCashCap(profile),
  );
  return round2(perDay * Math.max(0, days));
}

export function createReclaimEvent(params: {
  readonly id: string;
  readonly timestampMs: number;
  readonly eventType: ReclaimEventType;
  readonly habitTitle: string;
  readonly minutesReclaimed: number;
  readonly profile: BurnProfile;
  readonly cashAlreadyCreditedToday: number;
}): ReclaimEvent {
  const annualBurn = calculateAnnualCashBurn(params.profile);
  const dailyCap = calculateDailyCashCap(params.profile);
  const rawUnit = calculateCashUnit(params.profile);
  const remainingDailyBudget = Math.max(0, round2(dailyCap - params.cashAlreadyCreditedToday));
  const creditedCash = round2(Math.min(rawUnit, remainingDailyBudget));

  return {
    id: params.id,
    timestampMs: params.timestampMs,
    eventType: params.eventType,
    habitTitle: params.habitTitle,
    cashSaved: creditedCash,
    minutesReclaimed: Math.max(1, Math.round(params.minutesReclaimed)),
    againstAnnualBurnSnapshot: annualBurn,
    againstViceLabelSnapshot: params.profile.primaryViceLabel,
    dailyCapHit: creditedCash < round2(rawUnit),
  };
}

export function calculateLedgerSummary(
  profile: BurnProfile,
  events: readonly ReclaimEvent[],
): LedgerSummary {
  const annualCashBurn = calculateAnnualCashBurn(profile);
  const dailyBurnRate = round2(annualCashBurn / 365);
  const annualHoursLost = calculateAnnualHoursLost(profile.dailyScrollHours);
  const lifetimeYearsLost = calculateLifetimeYearsLost(profile.dailyScrollHours, profile.age);

  const totalCashSaved = round2(events.reduce((acc, e) => acc + e.cashSaved, 0));
  const totalMinutesReclaimed = events.reduce((acc, e) => acc + e.minutesReclaimed, 0);
  const debtPaybackRatio =
    annualCashBurn > 0 ? Math.min(1, round2(totalCashSaved / annualCashBurn)) : 0;

  return {
    annualCashBurn,
    dailyBurnRate,
    annualHoursLost,
    lifetimeYearsLost,
    totalCashSaved,
    totalMinutesReclaimed,
    debtPaybackRatio,
  };
}

export function formatCurrency(
  amount: number,
  currencyCode: string,
  locale: string = "en-US",
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: amount >= 100 ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function buildReclaimReceiptCopy(
  event: ReclaimEvent,
  currencyCode: string,
  locale: string = "en-US",
): {
  readonly badge: string;
  readonly minutesBadge: string;
  readonly contrastLine: string;
} {
  return {
    badge: LedgerCopy.savedBadge(formatCurrency(event.cashSaved, currencyCode, locale)),
    minutesBadge: LedgerCopy.reclaimedMinutesBadge(event.minutesReclaimed),
    contrastLine: LedgerCopy.savedAgainstBurnedLine(
      formatCurrency(event.againstAnnualBurnSnapshot, currencyCode, locale),
      event.againstViceLabelSnapshot,
    ),
  };
}
