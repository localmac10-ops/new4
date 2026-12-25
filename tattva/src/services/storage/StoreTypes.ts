import type { BurnProfile, DailyUse, ReclaimEvent, ReclaimEventType } from "../../core/math/types.ts";

export interface HabitReplacement {
  readonly id: string;
  readonly title: string;
  readonly minutes: number;
}

export interface TaperSettings {
  readonly baselineDailyUnits: number;
  readonly targetQuitWeeks: 4 | 8 | 12;
  readonly startedAtMs: number;
}

/** Daily use, logged from the Ledger or the Taper tab. */
export type TaperLogEntry = DailyUse;

export interface FeedRules {
  readonly instagramReels: boolean;
  readonly youtubeShorts: boolean;
  readonly tiktok: boolean;
  readonly friendSentReelGrace: boolean;
}

/** A swap that has started and is not logged yet. */
export interface RunningSwap {
  readonly habitTitle: string;
  readonly minutes: number;
  readonly startedAtMs: number;
  readonly eventType: Exclude<ReclaimEventType, "urge_beat">;
}

export interface AppSettings {
  readonly onboardingCompletedAtMs: number | null;
  /** True once any purchase or trial was active. Separates lapsed users from never-paid users. */
  readonly hasEverBeenEntitled: boolean;
  readonly shieldEnabled: boolean;
  readonly strictMode: boolean;
  readonly feedRules: FeedRules;
  readonly triggerWindows: readonly string[];
  readonly taper: TaperSettings | null;
  readonly ratingPromptShown: boolean;
  readonly lastCloudBackupMs: number | null;
  /** Missed local days (YYYY-MM-DD) the user bought back for their streak. */
  readonly restoredDays: readonly string[];
  /** One at a time. Stored, so closing the app does not reset its clock. */
  readonly runningSwap: RunningSwap | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  onboardingCompletedAtMs: null,
  hasEverBeenEntitled: false,
  shieldEnabled: false,
  strictMode: false,
  feedRules: { instagramReels: true, youtubeShorts: true, tiktok: true, friendSentReelGrace: true },
  triggerWindows: [],
  taper: null,
  ratingPromptShown: false,
  lastCloudBackupMs: null,
  restoredDays: [],
  runningSwap: null,
};

export interface AppSnapshot {
  readonly profile: BurnProfile | null;
  readonly habits: readonly HabitReplacement[];
  readonly events: readonly ReclaimEvent[];
  readonly taperLogs: readonly TaperLogEntry[];
  readonly settings: AppSettings;
}

export const EMPTY_SNAPSHOT: AppSnapshot = {
  profile: null,
  habits: [],
  events: [],
  taperLogs: [],
  settings: DEFAULT_SETTINGS,
};

/** Everything the app persists. One implementation over SQL, one in memory. */
export interface TattvaStore {
  load(): Promise<AppSnapshot>;
  saveProfile(profile: BurnProfile): Promise<void>;
  replaceHabits(habits: readonly HabitReplacement[]): Promise<void>;
  appendEvent(event: ReclaimEvent): Promise<void>;
  setTaperLog(entry: TaperLogEntry): Promise<void>;
  removeTaperLog(dayKey: string): Promise<void>;
  saveSettings(settings: AppSettings): Promise<void>;
  /** Replaces all local data with an imported snapshot. */
  replaceAll(snapshot: AppSnapshot): Promise<void>;
  eraseAll(): Promise<void>;
}
