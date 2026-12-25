import { localDayKey } from "../core/math/LedgerCalculator.ts";
import type { DailyUse } from "../core/math/types.ts";
import type { ShieldStatus } from "../services/native-bridge/ShieldBridge.ts";
import type { WidgetPendingLog } from "../services/native-bridge/WidgetBridge.ts";
import type { AppSettings, HabitReplacement, RunningSwap } from "../services/storage/StoreTypes.ts";

const DAY_MS = 86_400_000;

/** 1-based day counter since `startMs`. */
export function dayNumber(startMs: number, nowMs: number): number {
  return Math.max(1, Math.floor((nowMs - startMs) / DAY_MS) + 1);
}

/** Consecutive local days with at least one reclaim. Today not being logged yet does not break it. */
export function streakDays(
  timestampsMs: readonly number[],
  nowMs: number,
  utcOffsetMinutes: number,
  restoredDays: readonly string[] = [],
): number {
  const days = new Set([...timestampsMs.map((ms) => localDayKey(ms, utcOffsetMinutes)), ...restoredDays]);
  let cursor = days.has(localDayKey(nowMs, utcOffsetMinutes)) ? nowMs : nowMs - DAY_MS;
  let streak = 0;
  while (days.has(localDayKey(cursor, utcOffsetMinutes))) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}

/** Shorter streaks are quicker to rebuild than to buy back. */
export const MIN_RESTORABLE_STREAK = 3;

export interface StreakRestoreOffer {
  readonly missedDay: string;
  readonly brokenStreak: number;
}

/**
 * A streak can be bought back only when yesterday alone was missed. The day
 * before must have a real reclaim, so nobody can keep a streak alive by paying daily.
 */
export function streakRestoreOffer(
  timestampsMs: readonly number[],
  nowMs: number,
  utcOffsetMinutes: number,
  restoredDays: readonly string[],
): StreakRestoreOffer | null {
  const logged = new Set(timestampsMs.map((ms) => localDayKey(ms, utcOffsetMinutes)));
  const missedDay = localDayKey(nowMs - DAY_MS, utcOffsetMinutes);
  const dayBefore = nowMs - 2 * DAY_MS;
  if (logged.has(missedDay) || restoredDays.includes(missedDay)) return null;
  if (!logged.has(localDayKey(dayBefore, utcOffsetMinutes))) return null;
  const brokenStreak = streakDays(timestampsMs, dayBefore, utcOffsetMinutes, restoredDays);
  return brokenStreak >= MIN_RESTORABLE_STREAK ? { missedDay, brokenStreak } : null;
}

function nextDayKey(dayKey: string): string {
  return new Date(Date.parse(`${dayKey}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
}

/**
 * Full days with no use logged, oldest first. The Ledger asks about these before
 * it counts them. The start day is only part of a day, and today is still open.
 */
export function unloggedDays(uses: readonly DailyUse[], startDayKey: string, todayKey: string): readonly string[] {
  const logged = new Set(uses.map((u) => u.dayKey));
  const days: string[] = [];
  for (let day = nextDayKey(startDayKey); day < todayKey; day = nextDayKey(day)) {
    if (!logged.has(day)) days.push(day);
  }
  return days;
}

/** 1-based taper week, or "finished" once every week of the plan has passed. */
export function currentTaperWeek(
  startedAtMs: number,
  nowMs: number,
  totalWeeks: number,
): number | "finished" {
  const week = Math.floor(Math.max(0, nowMs - startedAtMs) / (7 * DAY_MS)) + 1;
  return week > totalWeeks ? "finished" : week;
}

/** The finish line shown in onboarding: today plus the taper length. */
export function resetDateMs(startMs: number, targetQuitWeeks: number): number {
  return startMs + targetQuitWeeks * 7 * DAY_MS;
}

export type AccessMode = "onboarding" | "active" | "lapsed";

/**
 * New users meet a hard paywall, so onboarding only completes with a purchase.
 * Someone who paid before and no longer does keeps a read-only Ledger ("lapsed").
 */
export function accessMode(entitled: boolean, settings: AppSettings, hasProfile: boolean): AccessMode {
  if (!hasProfile || settings.onboardingCompletedAtMs === null) return "onboarding";
  if (entitled) return "active";
  return settings.hasEverBeenEntitled ? "lapsed" : "onboarding";
}

/** Store policy: ask for a rating only after real use, once. */
export const RATING_PROMPT_EVENT_COUNT = 3;
export function shouldPromptRating(eventCount: number, alreadyShown: boolean): boolean {
  return !alreadyShown && eventCount >= RATING_PROMPT_EVENT_COUNT;
}

/** The Android service writes a heartbeat about every 15 minutes; two missed beats means the OEM killed it. */
export const HEARTBEAT_STALE_MS = 35 * 60_000;

/** The user wants blocking on, but the OS side is not doing it. */
export function isShieldDegraded(
  shieldEnabled: boolean,
  status: ShieldStatus,
  nowMs: number,
  platform: string,
): boolean {
  if (!shieldEnabled) return false;
  if (status.authorization !== "approved" || !status.blockingActive) return true;
  if (platform !== "android") return false;
  return status.lastHeartbeatMs === null || nowMs - status.lastHeartbeatMs > HEARTBEAT_STALE_MS;
}

/** Time still to go on a running swap. A clock set backwards cannot make it longer than the habit. */
export function swapMsLeft(swap: RunningSwap, nowMs: number): number {
  const length = swap.minutes * 60_000;
  return Math.min(length, Math.max(0, swap.startedAtMs + length - nowMs));
}

/**
 * The swap that widget taps start, timed from the tap. Taps arrive oldest first
 * and only one swap runs at a time, so the first tap on a habit that still exists wins.
 */
export function swapFromWidgetTaps(
  taps: readonly WidgetPendingLog[],
  habits: readonly HabitReplacement[],
): RunningSwap | null {
  for (const tap of taps) {
    const habit = habits.find((h) => h.id === tap.habitId);
    if (habit !== undefined) {
      return { habitTitle: habit.title, minutes: habit.minutes, startedAtMs: tap.timestampMs, eventType: "habit_swap" };
    }
  }
  return null;
}
