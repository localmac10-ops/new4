import type { BurnProfile, ForkType, NicotineProduct, ReclaimEvent, ReclaimEventType } from "../../core/math/types.ts";
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type AppSnapshot,
  type FeedRules,
  type HabitReplacement,
  type RunningSwap,
  type TaperLogEntry,
  type TaperSettings,
} from "./StoreTypes.ts";

/** Thrown when stored or imported data does not have the expected shape. */
export class SnapshotFormatError extends Error {
  constructor(path: string) {
    super(`Invalid snapshot field: ${path}`);
    this.name = "SnapshotFormatError";
  }
}

type Obj = Record<string, unknown>;

function obj(v: unknown, path: string): Obj {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new SnapshotFormatError(path);
  return v as Obj;
}
function str(v: unknown, path: string): string {
  if (typeof v !== "string") throw new SnapshotFormatError(path);
  return v;
}
function num(v: unknown, path: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new SnapshotFormatError(path);
  return v;
}
function bool(v: unknown, path: string): boolean {
  if (typeof v !== "boolean") throw new SnapshotFormatError(path);
  return v;
}
function arr(v: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(v)) throw new SnapshotFormatError(path);
  return v;
}
function oneOf<T extends string | number>(v: unknown, allowed: readonly T[], path: string): T {
  if (!allowed.includes(v as T)) throw new SnapshotFormatError(path);
  return v as T;
}
function nullable<T>(v: unknown, parse: (v: unknown, path: string) => T, path: string): T | null {
  return v === null || v === undefined ? null : parse(v, path);
}

const FORKS: readonly ForkType[] = ["reels", "nicotine", "both"];
const PRODUCTS: readonly NicotineProduct[] = ["cigarettes", "vapes", "pouches"];
const EVENT_TYPES: readonly ReclaimEventType[] = ["habit_swap", "urge_beat", "shield_completed"];
const QUIT_WEEKS: readonly (4 | 8 | 12)[] = [4, 8, 12];

export function parseProfile(v: unknown, path = "profile"): BurnProfile {
  const o = obj(v, path);
  const forkType = oneOf(o.forkType, FORKS, `${path}.forkType`);
  return {
    id: str(o.id, `${path}.id`),
    firstName: str(o.firstName, `${path}.firstName`),
    age: num(o.age, `${path}.age`),
    forkType,
    // Profiles from before the product question called all nicotine use vaping.
    nicotineProduct: forkType === "reels" ? null : oneOf(o.nicotineProduct ?? "vapes", PRODUCTS, `${path}.nicotineProduct`),
    primaryViceLabel: str(o.primaryViceLabel, `${path}.primaryViceLabel`),
    currencyCode: str(o.currencyCode, `${path}.currencyCode`),
    dailyScrollHours: num(o.dailyScrollHours, `${path}.dailyScrollHours`),
    weeklyCashSpend: num(o.weeklyCashSpend, `${path}.weeklyCashSpend`),
    hourlyTimeValue: num(o.hourlyTimeValue, `${path}.hourlyTimeValue`),
    baselineDailyUnits: num(o.baselineDailyUnits, `${path}.baselineDailyUnits`),
    targetQuitWeeks: oneOf(o.targetQuitWeeks, QUIT_WEEKS, `${path}.targetQuitWeeks`),
  };
}

export function parseHabit(v: unknown, path = "habit"): HabitReplacement {
  const o = obj(v, path);
  return {
    id: str(o.id, `${path}.id`),
    title: str(o.title, `${path}.title`),
    minutes: num(o.minutes, `${path}.minutes`),
  };
}

export function parseEvent(v: unknown, path = "event"): ReclaimEvent {
  const o = obj(v, path);
  return {
    id: str(o.id, `${path}.id`),
    timestampMs: num(o.timestampMs, `${path}.timestampMs`),
    eventType: oneOf(o.eventType, EVENT_TYPES, `${path}.eventType`),
    habitTitle: str(o.habitTitle, `${path}.habitTitle`),
    cashSaved: num(o.cashSaved, `${path}.cashSaved`),
    minutesReclaimed: num(o.minutesReclaimed, `${path}.minutesReclaimed`),
    againstAnnualBurnSnapshot: num(o.againstAnnualBurnSnapshot, `${path}.againstAnnualBurnSnapshot`),
    againstViceLabelSnapshot: str(o.againstViceLabelSnapshot, `${path}.againstViceLabelSnapshot`),
    dailyCapHit: bool(o.dailyCapHit, `${path}.dailyCapHit`),
  };
}

export function parseTaperLog(v: unknown, path = "taperLog"): TaperLogEntry {
  const o = obj(v, path);
  return { dayKey: str(o.dayKey, `${path}.dayKey`), unitsUsed: num(o.unitsUsed, `${path}.unitsUsed`) };
}

function parseFeedRules(v: unknown, path: string): FeedRules {
  const o = obj(v, path);
  return {
    instagramReels: bool(o.instagramReels, `${path}.instagramReels`),
    youtubeShorts: bool(o.youtubeShorts, `${path}.youtubeShorts`),
    tiktok: bool(o.tiktok, `${path}.tiktok`),
    friendSentReelGrace: bool(o.friendSentReelGrace, `${path}.friendSentReelGrace`),
  };
}

function parseTaper(v: unknown, path: string): TaperSettings {
  const o = obj(v, path);
  return {
    baselineDailyUnits: num(o.baselineDailyUnits, `${path}.baselineDailyUnits`),
    targetQuitWeeks: oneOf(o.targetQuitWeeks, QUIT_WEEKS, `${path}.targetQuitWeeks`),
    startedAtMs: num(o.startedAtMs, `${path}.startedAtMs`),
  };
}

function parseRunningSwap(v: unknown, path: string): RunningSwap {
  const o = obj(v, path);
  return {
    habitTitle: str(o.habitTitle, `${path}.habitTitle`),
    minutes: num(o.minutes, `${path}.minutes`),
    startedAtMs: num(o.startedAtMs, `${path}.startedAtMs`),
    eventType: oneOf(o.eventType, ["habit_swap", "shield_completed"] as const, `${path}.eventType`),
  };
}

/** Settings written by an older build may lack newer keys; those fall back to defaults. */
export function parseSettings(v: unknown, path = "settings"): AppSettings {
  const o = obj(v, path);
  const d = DEFAULT_SETTINGS;
  return {
    onboardingCompletedAtMs: nullable(o.onboardingCompletedAtMs, num, `${path}.onboardingCompletedAtMs`),
    hasEverBeenEntitled:
      o.hasEverBeenEntitled === undefined ? d.hasEverBeenEntitled : bool(o.hasEverBeenEntitled, `${path}.hasEverBeenEntitled`),
    shieldEnabled: o.shieldEnabled === undefined ? d.shieldEnabled : bool(o.shieldEnabled, `${path}.shieldEnabled`),
    strictMode: o.strictMode === undefined ? d.strictMode : bool(o.strictMode, `${path}.strictMode`),
    feedRules: o.feedRules === undefined ? d.feedRules : parseFeedRules(o.feedRules, `${path}.feedRules`),
    triggerWindows:
      o.triggerWindows === undefined
        ? d.triggerWindows
        : arr(o.triggerWindows, `${path}.triggerWindows`).map((w, i) => str(w, `${path}.triggerWindows[${i}]`)),
    taper: nullable(o.taper, parseTaper, `${path}.taper`),
    ratingPromptShown:
      o.ratingPromptShown === undefined ? d.ratingPromptShown : bool(o.ratingPromptShown, `${path}.ratingPromptShown`),
    lastCloudBackupMs: nullable(o.lastCloudBackupMs, num, `${path}.lastCloudBackupMs`),
    restoredDays:
      o.restoredDays === undefined
        ? d.restoredDays
        : arr(o.restoredDays, `${path}.restoredDays`).map((day, i) => str(day, `${path}.restoredDays[${i}]`)),
    runningSwap: nullable(o.runningSwap, parseRunningSwap, `${path}.runningSwap`),
  };
}

export function parseSnapshot(v: unknown): AppSnapshot {
  const o = obj(v, "snapshot");
  return {
    profile: nullable(o.profile, parseProfile, "profile"),
    habits: arr(o.habits, "habits").map((h, i) => parseHabit(h, `habits[${i}]`)),
    events: arr(o.events, "events").map((e, i) => parseEvent(e, `events[${i}]`)),
    taperLogs: arr(o.taperLogs, "taperLogs").map((t, i) => parseTaperLog(t, `taperLogs[${i}]`)),
    settings: parseSettings(o.settings),
  };
}
