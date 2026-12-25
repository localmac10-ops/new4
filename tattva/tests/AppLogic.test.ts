import test from "node:test";
import assert from "node:assert/strict";

import { LedgerHomeCopy } from "../src/core/copy/LedgerCopy.ts";
import { localDayKey } from "../src/core/math/LedgerCalculator.ts";
import type { ShieldStatus } from "../src/services/native-bridge/ShieldBridge.ts";
import {
  isTriggerWindow,
  TRIGGER_REMINDER_TIMES,
  trialReminderAtMs,
} from "../src/services/notifications/ReminderSchedule.ts";
import { DEFAULT_SETTINGS } from "../src/services/storage/StoreTypes.ts";
import {
  accessMode,
  currentTaperWeek,
  dayNumber,
  HEARTBEAT_STALE_MS,
  isShieldDegraded,
  resetDateMs,
  shouldPromptRating,
  streakDays,
  streakRestoreOffer,
  swapFromWidgetTaps,
  swapMsLeft,
  unloggedDays,
} from "../src/shell/AppLogic.ts";
import { deepLinkTarget } from "../src/shell/DeepLinks.ts";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 25, 20, 0);

test("localDayKey uses the local calendar day, not UTC", () => {
  assert.equal(localDayKey(NOW, 0), "2026-12-25");
  assert.equal(localDayKey(NOW, 330), "2026-12-26");
  assert.equal(localDayKey(Date.UTC(2026, 11, 25, 2, 0), -480), "2026-12-24");
});

test("dayNumber and currentTaperWeek are 1-based and survive a clock set backwards", () => {
  assert.equal(dayNumber(NOW, NOW), 1);
  assert.equal(dayNumber(NOW, NOW + DAY), 2);
  assert.equal(dayNumber(NOW, NOW - 5 * DAY), 1);
  assert.equal(currentTaperWeek(NOW, NOW - DAY, 8), 1);
  assert.equal(currentTaperWeek(NOW, NOW + 7 * DAY - 1, 8), 1);
  assert.equal(currentTaperWeek(NOW, NOW + 7 * DAY, 8), 2);
  assert.equal(currentTaperWeek(NOW, NOW + 56 * DAY - 1, 8), 8);
  assert.equal(currentTaperWeek(NOW, NOW + 56 * DAY, 8), "finished");
});

test("streakDays counts consecutive local days and allows today to be open", () => {
  assert.equal(streakDays([], NOW, 0), 0);
  assert.equal(streakDays([NOW, NOW - 1000], NOW, 0), 1);
  assert.equal(streakDays([NOW, NOW - DAY, NOW - 2 * DAY], NOW, 0), 3);
  assert.equal(streakDays([NOW - DAY, NOW - 2 * DAY], NOW, 0), 2);
  assert.equal(streakDays([NOW - 2 * DAY], NOW, 0), 0);
  assert.equal(streakDays([NOW, NOW - 2 * DAY], NOW, 0), 1);
  // 20:00 and 17:00 UTC are one UTC day but two days in India (UTC+5:30).
  assert.equal(streakDays([NOW, NOW - 3 * 3_600_000], NOW, 330), 2);
});

test("a restored day bridges the streak", () => {
  const logs = [NOW - 2 * DAY, NOW - 3 * DAY, NOW - 4 * DAY];
  assert.equal(streakDays(logs, NOW, 0), 0);
  assert.equal(streakDays(logs, NOW, 0, ["2026-12-24"]), 4);
});

test("streakRestoreOffer sells back yesterday only, once, for a streak of three or more", () => {
  const logs = [NOW - 2 * DAY, NOW - 3 * DAY, NOW - 4 * DAY];
  const offer = { missedDay: "2026-12-24", brokenStreak: 3 };
  assert.deepEqual(streakRestoreOffer(logs, NOW, 0, []), offer);
  assert.deepEqual(streakRestoreOffer([...logs, NOW], NOW, 0, []), offer);
  assert.equal(streakRestoreOffer(logs, NOW, 0, ["2026-12-24"]), null);
  assert.equal(streakRestoreOffer([...logs, NOW - DAY], NOW, 0, []), null);
  assert.equal(streakRestoreOffer(logs.slice(0, 2), NOW, 0, []), null);
  assert.equal(streakRestoreOffer(logs, NOW + DAY, 0, []), null);
  // The day before yesterday was itself bought back: no second purchase in a row.
  assert.equal(streakRestoreOffer(logs, NOW + DAY, 0, ["2026-12-24"]), null);
  assert.equal(streakRestoreOffer([], NOW, 0, []), null);
});

test("unloggedDays asks about full days only and skips the ones already answered", () => {
  assert.deepEqual(unloggedDays([], "2026-12-25", "2026-12-25"), []);
  assert.deepEqual(unloggedDays([], "2026-12-25", "2026-12-26"), []);
  assert.deepEqual(unloggedDays([], "2026-12-30", "2027-01-02"), ["2026-12-31", "2027-01-01"]);
  assert.deepEqual(unloggedDays([{ dayKey: "2026-12-31", unitsUsed: 0 }], "2026-12-30", "2027-01-02"), ["2027-01-01"]);
});

test("resetDateMs is the taper length from today", () => {
  assert.equal(resetDateMs(NOW, 8), NOW + 56 * DAY);
});

test("accessMode: hard paywall for new users, read-only Ledger for lapsed ones", () => {
  const done = { ...DEFAULT_SETTINGS, onboardingCompletedAtMs: NOW };
  assert.equal(accessMode(true, DEFAULT_SETTINGS, true), "onboarding");
  assert.equal(accessMode(true, done, false), "onboarding");
  assert.equal(accessMode(true, done, true), "active");
  assert.equal(accessMode(false, done, true), "onboarding");
  assert.equal(accessMode(false, { ...done, hasEverBeenEntitled: true }, true), "lapsed");
});

test("rating prompt waits for the third ReclaimEvent and fires once", () => {
  assert.equal(shouldPromptRating(2, false), false);
  assert.equal(shouldPromptRating(3, false), true);
  assert.equal(shouldPromptRating(10, true), false);
});

test("isShieldDegraded", () => {
  const healthy: ShieldStatus = {
    authorization: "approved",
    blockingActive: true,
    lastHeartbeatMs: NOW - 60_000,
    prominentDisclosureAccepted: true,
  };
  assert.equal(isShieldDegraded(true, healthy, NOW, "android"), false);
  assert.equal(isShieldDegraded(false, { ...healthy, blockingActive: false }, NOW, "android"), false);
  assert.equal(isShieldDegraded(true, { ...healthy, authorization: "denied" }, NOW, "ios"), true);
  assert.equal(isShieldDegraded(true, { ...healthy, blockingActive: false }, NOW, "ios"), true);
  const stale = { ...healthy, lastHeartbeatMs: NOW - HEARTBEAT_STALE_MS - 1 };
  assert.equal(isShieldDegraded(true, stale, NOW, "android"), true);
  assert.equal(isShieldDegraded(true, { ...healthy, lastHeartbeatMs: null }, NOW, "android"), true);
  // The iOS monitor extension legitimately beats hours apart.
  assert.equal(isShieldDegraded(true, stale, NOW, "ios"), false);
});

test("a swap can be confirmed only once the habit's full minutes have passed", () => {
  const walk = { habitTitle: "15-Min Walk", minutes: 15, startedAtMs: NOW, eventType: "habit_swap" } as const;
  assert.equal(swapMsLeft(walk, NOW), 15 * 60_000);
  assert.equal(swapMsLeft(walk, NOW + 15 * 60_000 - 1), 1);
  assert.equal(swapMsLeft(walk, NOW + 15 * 60_000), 0);
  // The clock runs from the stored start, however long the app was closed.
  assert.equal(swapMsLeft(walk, NOW + DAY), 0);
  assert.equal(swapMsLeft(walk, NOW - DAY), 15 * 60_000);
  assert.equal(LedgerHomeCopy.swapTimeLeft(900), "15:00 left");
  assert.equal(LedgerHomeCopy.swapTimeLeft(9), "0:09 left");
});

test("widget taps start one swap, timed from the oldest tap on a habit that still exists", () => {
  const habits = [
    { id: "walk_15", title: "15-Min Walk", minutes: 15 },
    { id: "breathing_2", title: "2-Min Breathing", minutes: 2 },
  ];
  const taps = [
    { habitId: "removed", timestampMs: NOW - 3000 },
    { habitId: "walk_15", timestampMs: NOW - 2000 },
    { habitId: "breathing_2", timestampMs: NOW - 1000 },
  ];
  assert.deepEqual(swapFromWidgetTaps(taps, habits), {
    habitTitle: "15-Min Walk",
    minutes: 15,
    startedAtMs: NOW - 2000,
    eventType: "habit_swap",
  });
  assert.equal(swapFromWidgetTaps([], habits), null);
  assert.equal(swapFromWidgetTaps(taps.slice(0, 1), habits), null);
});

test("trial reminder fires 24 hours before the trial ends", () => {
  assert.equal(trialReminderAtMs(NOW, 3), NOW + 2 * DAY);
  assert.equal(trialReminderAtMs(NOW, 1), null);
  assert.equal(trialReminderAtMs(NOW, 0), null);
});

test("isTriggerWindow accepts only the five known windows", () => {
  for (const window of Object.keys(TRIGGER_REMINDER_TIMES)) assert.equal(isTriggerWindow(window), true);
  assert.equal(isTriggerWindow("lunch"), false);
  assert.equal(isTriggerWindow("toString"), false);
});

test("deepLinkTarget routes only the two native links", () => {
  assert.equal(deepLinkTarget("tattva://swap"), "swap");
  assert.equal(deepLinkTarget("tattva://swap?source=shield"), "swap");
  assert.equal(deepLinkTarget("tattva://shield?action=repair"), "shield");
  assert.equal(deepLinkTarget("tattva://vault"), null);
  assert.equal(deepLinkTarget("tattva://swapper"), null);
  assert.equal(deepLinkTarget("https://swap"), null);
  assert.equal(deepLinkTarget(undefined), null);
});
