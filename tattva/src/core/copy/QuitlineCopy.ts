/** Quitlines run by public health services. What a call costs differs by country, so never call them all free. */
export interface Quitline {
  /** The region subtag of a locale tag, such as the GB in en-GB. */
  readonly region: "US" | "GB" | "IN" | "CA" | "AU";
  readonly country: string;
  /** The number as shown, for dialling by hand. */
  readonly number: string;
  /** The digits handed to the dialer. */
  readonly dial: string;
  readonly cost: string;
}

export const Quitlines: readonly Quitline[] = [
  { region: "US", country: "United States", number: "1-800-QUIT-NOW", dial: "18007848669", cost: "Toll-free" },
  { region: "GB", country: "England", number: "0300 123 1044", dial: "03001231044", cost: "Standard call rate" },
  { region: "IN", country: "India", number: "1800-11-2356", dial: "1800112356", cost: "Toll-free" },
  { region: "CA", country: "Canada", number: "1-866-366-3667", dial: "18663663667", cost: "Toll-free" },
  { region: "AU", country: "Australia", number: "13 7848", dial: "137848", cost: "Local call rate" },
];

export const QuitlineCopy = {
  linkCta: "Talk to a quitline",
  title: "Quitlines",
  intro: "Advice on quitting from public health services. Opening hours differ by country. Tap a number to open your dialer, or dial it by hand.",
  close: "Close",
} as const;

/** The quitline for the locale's region first, then the rest in registry order. */
export function orderedQuitlines(locale: string): readonly Quitline[] {
  // Language, an optional four-letter script, then the region.
  const region = /^[a-z]{2,3}(?:[-_][a-z]{4})?[-_]([a-z]{2})(?![a-z0-9])/i.exec(locale)?.[1]?.toUpperCase();
  return [...Quitlines.filter((q) => q.region === region), ...Quitlines.filter((q) => q.region !== region)];
}
