import { LedgerCopy } from "../copy/LedgerCopy.ts";
import type { BurnProfile, DailyUse, LedgerClock, LedgerSummary, ReclaimEvent, ReclaimEventType } from "./types.ts";

/** The starting value of the daily-use question, and the count assumed for profiles saved before it was asked. */
export const DEFAULT_DAILY_USES = 10;
export const MAX_DAILY_USES = 60;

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

/** Nicotine savings are measured against logged use. Reels-only savings are measured in minutes taken back. */
export function tracksUse(profile: BurnProfile): boolean {
  return profile.forkType !== "reels";
}

export function usualDailyUses(profile: BurnProfile): number {
  return profile.baselineDailyUnits > 0 ? profile.baselineDailyUnits : DEFAULT_DAILY_USES;
}

/** Cash one swap stands for: the cost of the use it replaced, or for reels-only users the value of its minutes. */
export function calculateSwapCash(profile: BurnProfile, minutes: number): number {
  if (!tracksUse(profile)) return (minutes / 60) * profile.hourlyTimeValue;
  return calculateAnnualCashBurn(profile) / 365 / usualDailyUses(profile);
}

/** Most cash a single day can save: what a usual day costs. */
export function calculateDailyCashCap(profile: BurnProfile): number {
  return round2(calculateAnnualCashBurn(profile) / 365);
}

/** What a day leaves unspent at this many uses. Negative once use passes the usual amount. */
export function calculateUnspentCash(profile: BurnProfile, unitsUsed: number): number {
  const dailyBurnRate = calculateAnnualCashBurn(profile) / 365;
  return round2(dailyBurnRate * (1 - unitsUsed / usualDailyUses(profile)));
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

/** Local calendar day as YYYY-MM-DD. `utcOffsetMinutes` is east-positive. */
export function localDayKey(nowMs: number, utcOffsetMinutes: number): string {
  return new Date(nowMs + utcOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

/** Start of the local calendar day containing nowMs, given the device's UTC offset. */
export function startOfLocalDayMs(nowMs: number, utcOffsetMinutes: number): number {
  const offsetMs = utcOffsetMinutes * 60_000;
  const dayMs = 86_400_000;
  return Math.floor((nowMs + offsetMs) / dayMs) * dayMs - offsetMs;
}

/** Projected savings if swaps of these lengths are completed every day for the given number of days. */
export function projectSavings(profile: BurnProfile, swapMinutes: readonly number[], days: number): number {
  const perDay = Math.min(
    swapMinutes.reduce((acc, minutes) => acc + round2(calculateSwapCash(profile, minutes)), 0),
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
  readonly unitsUsedToday: number;
}): ReclaimEvent {
  const annualBurn = calculateAnnualCashBurn(params.profile);
  const rawUnit = calculateSwapCash(params.profile, params.minutesReclaimed);
  const unspentToday = calculateUnspentCash(params.profile, params.unitsUsedToday);
  const remainingDailyBudget = Math.max(0, round2(unspentToday - params.cashAlreadyCreditedToday));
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

/**
 * Cash saved, day by day.
 * - A full past day with logged use saves what was left unspent. Going over the usual amount subtracts.
 * - Today, the part-day of onboarding, and days nobody answered for count only their swaps,
 *   and never more than the logged use leaves unspent.
 */
function calculateCashSaved(
  profile: BurnProfile,
  events: readonly ReclaimEvent[],
  uses: readonly DailyUse[],
  clock: LedgerClock,
): { readonly total: number; readonly today: number } {
  const swapCash = new Map<string, number>();
  for (const e of events) {
    const day = localDayKey(e.timestampMs, clock.utcOffsetMinutes);
    swapCash.set(day, (swapCash.get(day) ?? 0) + e.cashSaved);
  }
  const used = new Map(tracksUse(profile) ? uses.map((u) => [u.dayKey, u.unitsUsed] as const) : []);

  let total = 0;
  let today = 0;
  for (const day of new Set([...swapCash.keys(), ...used.keys()])) {
    const unitsUsed = used.get(day);
    const unspent = calculateUnspentCash(profile, unitsUsed ?? 0);
    const wholeDayKnown = unitsUsed !== undefined && day > clock.startDayKey && day < clock.todayKey;
    const saved = wholeDayKnown ? unspent : Math.min(swapCash.get(day) ?? 0, unspent);
    total += saved;
    if (day === clock.todayKey) today = saved;
  }
  return { total: Math.max(0, round2(total)), today: Math.max(0, round2(today)) };
}

export function calculateLedgerSummary(
  profile: BurnProfile,
  events: readonly ReclaimEvent[],
  uses: readonly DailyUse[],
  clock: LedgerClock,
): LedgerSummary {
  const annualCashBurn = calculateAnnualCashBurn(profile);
  const dailyBurnRate = round2(annualCashBurn / 365);
  const annualHoursLost = calculateAnnualHoursLost(profile.dailyScrollHours);
  const lifetimeYearsLost = calculateLifetimeYearsLost(profile.dailyScrollHours, profile.age);

  const { total: totalCashSaved, today: cashSavedToday } = calculateCashSaved(profile, events, uses, clock);
  const totalMinutesReclaimed = events.reduce((acc, e) => acc + e.minutesReclaimed, 0);
  const debtPaybackRatio =
    annualCashBurn > 0 ? Math.min(1, round2(totalCashSaved / annualCashBurn)) : 0;

  return {
    annualCashBurn,
    dailyBurnRate,
    annualHoursLost,
    lifetimeYearsLost,
    totalCashSaved,
    cashSavedToday,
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
