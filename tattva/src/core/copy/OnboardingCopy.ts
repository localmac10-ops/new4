export type OnboardingStepId =
  | "S01" | "S02" | "S03" | "S04" | "S05" | "S06" | "S07"
  | "S08" | "S09" | "S10" | "S11" | "S12" | "S13" | "S14"
  | "S15" | "S16" | "S17" | "S18" | "S19" | "S20" | "S21"
  | "S22" | "S23" | "S24" | "S25" | "S26" | "S27" | "S28";

export interface OnboardingScreenCopy {
  readonly headline: string;
  readonly subhead: string;
  readonly cta: string;
}

export const OnboardingCopy: Readonly<Record<OnboardingStepId, OnboardingScreenCopy>> = {
  S01: {
    headline: "Stop burning your money & focus.",
    subhead: "Every good habit you build pays back the cash and hours your vices stole.",
    cta: "Start Reset",
  },
  S02: {
    headline: "Meet your Taत्त्व Ledger.",
    subhead: "Your live record of burned cash reclaimed into real momentum.",
    cta: "Claim My Ledger",
  },
  S03: {
    headline: "What's draining you most right now?",
    subhead: "We'll tune your shield, taper plan, and savings math around it.",
    cta: "Continue",
  },
  S04: {
    headline: "Where did you hear about Taत्त्व?",
    subhead: "Helps us know which creators and guides actually help.",
    cta: "Continue",
  },
  S05: {
    headline: "How many hours a day do you lose to Reels, Shorts, or feeds?",
    subhead: "Be honest—this powers your real lifetime calculation.",
    cta: "Continue",
  },
  S06: {
    headline: "How much do you use, and what does it cost you?",
    subhead: "Your savings are worked out from these two numbers and what you log.",
    cta: "Continue",
  },
  S07: {
    headline: "When do cravings or doomscrolling hit hardest?",
    subhead: "Pick all that apply. We time your reminders around them.",
    cta: "Continue",
  },
  S08: {
    headline: "Have you tried cutting back with willpower alone?",
    subhead: "Willpower fades when you're tired. Replacement systems compound.",
    cta: "See Why Systems Win",
  },
  S09: {
    headline: "How old are you?",
    subhead: "Stays on this phone. Used only to estimate the years scrolling costs you.",
    cta: "Continue",
  },
  S10: {
    headline: "Which of these feel familiar?",
    subhead: "Naming the cost is the first step to ending it.",
    cta: "Continue",
  },
  S11: {
    headline: "You don't need to delete Instagram—just kill the infinite feed.",
    subhead: "Block Reels & Shorts while keeping DMs, friends, and tutorials open.",
    cta: "That's What I Need",
  },
  S12: {
    headline: "Calculating your annual burn rate…",
    subhead: "Mapping your cash drain, trigger windows, and reclaim ledger.",
    cta: "",
  },
  S13: {
    headline: "Your Burn Rate Revealed",
    subhead: "Not a medical diagnosis—pure math from your own numbers.",
    cta: "Fix This Now",
  },
  S14: {
    headline: "Every good habit now pays back your burned debt.",
    subhead: "Swap one craving or blocked scroll for a good habit and stamp real savings.",
    cta: "Pick My 3 Habits",
  },
  S15: {
    headline: "Choose 3 replacement habits to earn back your cash & time.",
    subhead: "You can edit or add more anytime in your Vault.",
    cta: "Lock My 3 Habits",
  },
  S16: {
    headline: "Your Taत्त्व Reset Date is set.",
    subhead: "A specific date turns a vague wish into a real finish line.",
    cta: "Set Up My Shield",
  },
  S17: {
    headline: "Step 1 of 2: Protect your focus.",
    subhead: "Grant OS blocking permission so Taत्त्व can guard your feeds.",
    cta: "Continue",
  },
  S18: {
    headline: "Lock your trigger feeds (keep essentials open).",
    subhead: "Targeted friction beats blocking your entire phone.",
    cta: "Save Shield Rules",
  },
  S19: {
    headline: "Step 2 of 2: Get alerted before cravings—and before any trial ends.",
    subhead: "Timely nudges beat late-night relapses.",
    cta: "Enable Reminders",
  },
  S20: {
    headline: "Start a habit swap in 1 tap from your Lock Screen.",
    subhead: "It counts once the habit's full time has passed and you confirm it in Taत्त्व.",
    cta: "Continue",
  },
  S21: {
    headline: "Built for people tired of leaky streak apps.",
    subhead: "Real blocking, real savings math, zero gimmicks.",
    cta: "Try My First Swap",
  },
  S22: {
    headline: "Try your first Habit Swap right now.",
    subhead: "Hold for 10 seconds to calm a craving and stamp your first reclaimed cash.",
    cta: "Hold to Swap",
  },
  S23: {
    headline: "Your habits never touch our servers.",
    subhead: "Everything sits in an encrypted database on this phone. Backups are optional.",
    cta: "Continue to Pledge",
  },
  S24: {
    headline: "Sign your Taत्त्व Reclaim Pact.",
    subhead: "Draw your signature and hold to commit.",
    cta: "Hold to Commit",
  },
  S25: {
    headline: "Start your reset free for 3 days.",
    subhead: "No Payment Due Now.",
    cta: "Try for $0.00",
  },
  S26: {
    headline: "We'll send a reminder before your trial ends.",
    subhead: "Cancel anytime in your App Store or Google Play subscription settings.",
    cta: "Continue for $0.00",
  },
  S27: {
    headline: "Start your 3-day FREE trial to continue",
    subhead: "Choose your plan to unlock your full Ledger, Shield, and Taper engine.",
    cta: "Start 3-Day Free Trial",
  },
  S28: {
    headline: "One-time recovery offer before you leave.",
    subhead: "Keep your Ledger and Shield active for 50% off your first year.",
    cta: "Claim 50% Off",
  },
} as const;

/** Choice labels. Ids are stored and sent to analytics unless noted; labels are display-only. */
export const ForkOptions = [
  { id: "reels", label: "Reels & Shorts" },
  { id: "nicotine", label: "Smoking, Vaping or Pouches" },
  { id: "both", label: "Both — Full Dopamine Reset" },
] as const;

/** Asked on S03 under the fork. Stays on the device: it is never sent to analytics. */
export const ProductOptions = [
  { id: "cigarettes", label: "Cigarettes" },
  { id: "vapes", label: "Vapes" },
  { id: "pouches", label: "Nicotine Pouches" },
] as const;

export const AttributionOptions = [
  { id: "tiktok", label: "TikTok" },
  { id: "instagram", label: "Instagram" },
  { id: "youtube", label: "YouTube" },
  { id: "friend", label: "Friend" },
  { id: "reddit", label: "Reddit" },
  { id: "store_search", label: "Store Search" },
] as const;
export type AttributionSource = (typeof AttributionOptions)[number]["id"];

export const TriggerWindowOptions = [
  { id: "waking_up", label: "Waking up" },
  { id: "work_breaks", label: "Work breaks" },
  { id: "stress", label: "Stress" },
  { id: "before_bed", label: "Before bed" },
  { id: "with_coffee", label: "With coffee" },
] as const;
export type TriggerWindow = (typeof TriggerWindowOptions)[number]["id"];

export const SymptomOptions = [
  { id: "brain_fog", label: "Brain fog" },
  { id: "short_focus", label: "Short focus" },
  { id: "cash_guilt", label: "Wasted cash guilt" },
  { id: "poor_sleep", label: "Poor sleep" },
  { id: "anxiety", label: "Anxious without it" },
] as const;
export type Symptom = (typeof SymptomOptions)[number]["id"];

/** Parameterized and secondary lines for the onboarding screens. */
export const OnboardingDetailCopy = {
  back: "Back",
  s01SavedFace: (formattedDailyBurn: string): string => `+${formattedDailyBurn} every day you stay free`,
  s01BurnedFace: (formattedAnnualBurn: string): string => `-${formattedAnnualBurn}/yr`,
  s02Stamp: (formattedZero: string): string => `Day 0 · ${formattedZero} Reclaimed · Today`,
  s03ProductQuestion: "Which one do you use most?",
  s05HoursValue: (hours: number): string => (hours >= 10 ? "10h+" : `${hours}h`),
  s06PerWeek: "Spend per week",
  s08Yes: "Yes — it didn't stick",
  s08No: "Not really",
  s08SystemLabel: "Taत्त्व System",
  s08WillpowerLabel: "Willpower Alone",
  s08ChartNote: "Illustration of the idea, not a measured result.",
  s09NicotineSubhead: "Stays on this phone. It does not change your savings.",
  s09AgeValue: (age: number): string => `${age}`,
  s09FirstNameLabel: "First name (optional)",
  s09FirstNameNote: "Appears on your Ledger and Pledge. Never leaves this device.",
  s11BlockedLabel: "Reels — blocked",
  s11OpenLabel: "DMs — open",
  s13Reveal: (formattedAnnualBurn: string, lifetimeYears: number | null): string =>
    lifetimeYears === null
      ? `You're on track to burn ${formattedAnnualBurn} every year.`
      : `You're on track to burn ${formattedAnnualBurn} and ${lifetimeYears.toFixed(1)} years of your life.`,
  s13FocusValueNote: "Cash figure values your scrolling hours as lost focus time.",
  s13DotGridCaption: "Each dot is a year you have left. Red dots are on course to be scrolled away.",
  s14Equation: (swap: string, formattedUnit: string): string =>
    `${swap} → +${formattedUnit} Saved Against Burned Cash`,
  s15Picked: (count: number): string => `${count} of 3 chosen`,
  s16ResetDate: (formattedDate: string): string => `Your Taत्त्व Reset Date: ${formattedDate}`,
  s16Day30: (formattedAmount: string): string => `Day 30 · ${formattedAmount} reclaimed`,
  s16Year1: (formattedAmount: string): string => `Year 1 · ${formattedAmount} reclaimed`,
  s16ProjectionNote: "Projection if you complete your 3 habit swaps every day.",
  s16ProjectionUseNote: "Projection if 3 swaps a day each replace one use.",
  s17IosMockTitle: "“Taत्त्व” Would Like to Access Screen Time",
  s17IosMockBody: "Providing access lets Taत्त्व restrict the apps you choose. Your data stays on this iPhone.",
  s17IosMockContinue: "Continue",
  s17IosMockDeny: "Don't Allow",
  s17IosHint: "Tap Continue on the next system prompt.",
  s17IosSkip: "Skip for now",
  s18IosPickCta: "Choose Apps to Lock",
  s18IosPicked: (apps: number, categories: number, domains: number): string =>
    `${apps} apps · ${categories} categories · ${domains} sites locked`,
  s18IosWebNote: "Short-form sites in Safari are covered where iOS allows it.",
  s18AndroidInstagram: "Instagram Reels",
  s18AndroidYoutube: "YouTube Shorts",
  s18AndroidTiktok: "TikTok",
  s18AndroidGrace: "Friend-Sent Reel Grace",
  s18AndroidGraceNote: "The first video plays, so a Reel a friend sent you still opens. The first swipe to the next one is blocked.",
  s18AndroidOemCheck: "Keep Shield alive on this phone",
  s18ShieldSkippedNote: "Shield is off for now. Turn it on anytime in the Shield tab.",
  /** Sideload test build only. */
  noBlockerNote: "This test copy has no feed blocker, so your phone can install it. Everything else works.",
  s19MockTitle: "“Taत्त्व” Would Like to Send You Notifications",
  s19MockAllow: "Allow",
  s19MockDeny: "Don't Allow",
  s19Skip: "Not now",
  /** Android widgets sit on the Home Screen. The registry headline describes the iOS Lock Screen widget. */
  s20AndroidHeadline: "Start a habit swap in 1 tap from your Home Screen.",
  s20WidgetButton: (habitTitle: string): string => `Start ${habitTitle}`,
  s21Proof: [
    "Blocks the Reels and Shorts feed, not the whole app.",
    "Every saved dollar comes from the numbers you entered.",
    "No account. Your data stays encrypted on your phone.",
  ],
  s22HoldProgress: (secondsLeft: number): string => `${secondsLeft}s`,
  s22Continue: "Keep Going",
  s23Points: [
    "Encrypted database on this device",
    "Optional backup, encrypted with a passphrase only you know",
    "No account, no email, no habit data on our servers",
  ],
  s24Pledge: (formattedAnnualBurn: string, annualHours: number | null): string =>
    annualHours === null
      ? `I PLEDGE TO RECLAIM ${formattedAnnualBurn} THIS YEAR.`
      : `I PLEDGE TO RECLAIM ${formattedAnnualBurn} & ${Math.round(annualHours)} HOURS THIS YEAR.`,
  s24SignHere: "Sign here",
  s24Clear: "Clear",
  s24Stamp: "COMMITTED",
} as const;
