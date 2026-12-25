import type { ForkType, NicotineProduct } from "../math/types.ts";

export const LedgerCopy = {
  cardHeader: "Taत्त्व LEDGER",
  savedBadge: (formattedAmount: string): string => `+${formattedAmount} SAVED`,
  reclaimedMinutesBadge: (minutes: number): string => `+${minutes} MIN RECLAIMED`,
  /** Mandatory direct contrast line requested for every good-habit swap & receipt */
  savedAgainstBurnedLine: (formattedAnnualBurn: string, viceLabel: string): string =>
    `Saved against the ${formattedAnnualBurn}/yr you were burning on ${viceLabel}`,
  burnedDebtSummary: (formattedAnnualBurn: string, lifetimeYears: number): string =>
    `Burned pace: ${formattedAnnualBurn}/yr · ${lifetimeYears.toFixed(1)} yrs of life`,
  dailyCapReachedNote: "There is no more cash to save today. Minutes and streak still count.",
} as const;

const ProductViceLabels: Readonly<Record<NicotineProduct, string>> = {
  cigarettes: "smoking",
  vapes: "vaping",
  pouches: "nicotine pouches",
};

/** Burn label used in the contrast line ("…you were burning on {label}"). A null product means reels only. */
export function viceLabel(fork: ForkType, product: NicotineProduct | null): string {
  if (product === null) return "Reels & Shorts";
  return fork === "both" ? `${ProductViceLabels[product]} & scrolling` : ProductViceLabels[product];
}

/** What one use is called, by product. */
export const ProductCopy: Readonly<Record<NicotineProduct, { readonly plural: string; readonly logCta: string; readonly oneSkipped: string }>> = {
  cigarettes: { plural: "cigarettes", logCta: "I Smoked One", oneSkipped: "1 Cigarette Skipped" },
  vapes: { plural: "vape breaks", logCta: "I Vaped", oneSkipped: "1 Vape Break Skipped" },
  pouches: { plural: "pouches", logCta: "I Used a Pouch", oneSkipped: "1 Pouch Skipped" },
};

export const LedgerHomeCopy = {
  tabTitle: "Ledger",
  dayStamp: (day: number, streak: number): string =>
    streak >= 2 ? `Day ${day} · ${streak}-day streak` : `Day ${day}`,
  streakBrokenTitle: (days: number): string => `Your ${days}-day streak broke yesterday`,
  streakBrokenBody: "Buy back the one day you missed. This is a one-time payment. It adds no cash or minutes to your Ledger.",
  streakRestoreCta: (localizedPrice: string): string => `Restore Streak · ${localizedPrice}`,
  burnedLabel: "BURNING",
  reclaimedLabel: "RECLAIMED",
  perYear: "/yr",
  todayLine: (formattedToday: string, formattedCap: string): string =>
    `Today ${formattedToday} of ${formattedCap}`,
  minutesTotal: (minutes: number): string => `${minutes} min reclaimed`,
  habitsHeader: "Swap an urge for a habit",
  habitSwapCta: "Swap",
  habitMinutes: (minutes: number): string => `${minutes} min`,
  swapRunningHeader: "Swap in progress",
  swapTimeLeft: (secondsLeft: number): string =>
    `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")} left`,
  swapRunningNote: "Nothing is logged until the time is up and you confirm it.",
  swapTimeUp: "Time is up. Did you do it?",
  swapConfirmCta: "I Did It",
  swapCancel: "Cancel",
  urgeCta: "I Feel an Urge",
  urgeFreeCta: "Craving now? 60-second help, free",
  urgeTitle: "Ride it out for 60 seconds",
  urgeBreatheIn: "Breathe in",
  urgeBreatheOut: "Breathe out",
  urgeSecondsLeft: (seconds: number): string => `${seconds}s`,
  urgeHabitTitle: "Urge Beat",
  urgeCancel: "Cancel",
  receiptDone: "Done",
  receiptShare: "Share Receipt",
  recentHeader: "Recent receipts",
  emptyReceipts: "Your first swap stamps your first receipt.",
  greeting: (firstName: string): string => (firstName === "" ? "Your Ledger" : `${firstName}'s Ledger`),
} as const;

/** Logging real use, and asking about days with no answer. */
export const UseCopy = {
  dailyQuestion: (plural: string): string => `How many ${plural} a day?`,
  todayLine: (used: number, usual: number): string => `${used} today · usually ${usual}`,
  paceLine: (formattedAmount: string): string => `Stop here and today saves ${formattedAmount}.`,
  usualReachedLine: "That is your usual amount. Today saves nothing.",
  overLine: (formattedAmount: string): string => `Today is costing ${formattedAmount} more than usual.`,
  firstDayLine: "Today is only part of a day, so just your swaps count. Full days start tomorrow.",
  undoCta: "Undo",
  checkInYesterday: (plural: string): string => `How many ${plural} yesterday?`,
  checkInDays: (plural: string, days: number): string => `How many ${plural} a day over the last ${days} days?`,
  checkInNote: "A day without an answer counts only your swaps.",
  checkInSave: "Save",
  checkInNone: "None at All",
} as const;
