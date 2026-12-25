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

/** Burn label by fork, used in the contrast line ("…you were burning on {label}"). */
export const ViceLabels = {
  reels: "Reels & Shorts",
  nicotine: "vaping",
  both: "vaping & scrolling",
} as const;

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
  todayLine: (used: number, usual: number): string => `${used} used today · usually ${usual}`,
  paceLine: (formattedAmount: string): string => `Stop here and today saves ${formattedAmount}.`,
  usualReachedLine: "That is your usual amount. Today saves nothing.",
  overLine: (formattedAmount: string): string => `Today is costing ${formattedAmount} more than usual.`,
  firstDayLine: "Today is only part of a day, so just your swaps count. Full days start tomorrow.",
  logCta: "I Used One",
  undoCta: "Undo",
  checkInYesterday: "How many did you use yesterday?",
  checkInDays: (days: number): string => `How many a day did you use over the last ${days} days?`,
  checkInNote: "Only days you answer for count as saved.",
  checkInSave: "Save",
  checkInNone: "None at All",
} as const;
