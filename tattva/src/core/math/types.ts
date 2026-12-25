export type ForkType = "reels" | "nicotine" | "both";
export type NicotineProduct = "cigarettes" | "vapes" | "pouches";
export type ReclaimEventType = "habit_swap" | "urge_beat" | "shield_completed";

export interface BurnProfile {
  readonly id: string;
  readonly firstName: string;
  readonly age: number;
  readonly forkType: ForkType;
  /** What the user mostly uses. Null exactly when forkType is "reels". */
  readonly nicotineProduct: NicotineProduct | null;
  readonly primaryViceLabel: string;
  readonly currencyCode: string;
  readonly dailyScrollHours: number;
  readonly weeklyCashSpend: number;
  readonly hourlyTimeValue: number;
  /** Usual uses a day before starting. 0 for reels-only users. */
  readonly baselineDailyUnits: number;
  readonly targetQuitWeeks: 4 | 8 | 12;
}

export interface ReclaimEvent {
  readonly id: string;
  readonly timestampMs: number;
  readonly eventType: ReclaimEventType;
  readonly habitTitle: string;
  readonly cashSaved: number;
  readonly minutesReclaimed: number;
  readonly againstAnnualBurnSnapshot: number;
  readonly againstViceLabelSnapshot: string;
  readonly dailyCapHit: boolean;
}

/** Uses logged for one local calendar day. A day without an entry is unanswered, not zero. */
export interface DailyUse {
  /** Local calendar day, YYYY-MM-DD. */
  readonly dayKey: string;
  readonly unitsUsed: number;
}

/** The days a savings total is worked out against. */
export interface LedgerClock {
  /** The day onboarding finished. It is only part of a day. */
  readonly startDayKey: string;
  readonly todayKey: string;
  readonly utcOffsetMinutes: number;
}

export interface LedgerSummary {
  readonly annualCashBurn: number;
  readonly dailyBurnRate: number;
  readonly annualHoursLost: number;
  readonly lifetimeYearsLost: number;
  readonly totalCashSaved: number;
  readonly cashSavedToday: number;
  readonly totalMinutesReclaimed: number;
  readonly debtPaybackRatio: number;
}

export interface TaperWeek {
  readonly weekNumber: number;
  readonly dailyAllowance: number;
  readonly avoidedUnitsPerDay: number;
}

export interface TaperPlan {
  readonly baselineDailyUnits: number;
  readonly targetQuitWeeks: 4 | 8 | 12;
  readonly weeks: readonly TaperWeek[];
}
