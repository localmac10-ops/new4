export type ForkType = "reels" | "nicotine" | "both";
export type ReclaimEventType = "habit_swap" | "urge_beat" | "shield_completed";

export interface BurnProfile {
  readonly id: string;
  readonly firstName: string;
  readonly age: number;
  readonly forkType: ForkType;
  readonly primaryViceLabel: string;
  readonly currencyCode: string;
  readonly dailyScrollHours: number;
  readonly weeklyCashSpend: number;
  readonly hourlyTimeValue: number;
  readonly baselineDailyTriggers: number;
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

export interface LedgerSummary {
  readonly annualCashBurn: number;
  readonly dailyBurnRate: number;
  readonly annualHoursLost: number;
  readonly lifetimeYearsLost: number;
  readonly totalCashSaved: number;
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
