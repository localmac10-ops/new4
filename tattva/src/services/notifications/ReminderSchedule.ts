import type { TriggerWindow } from "../../core/copy/OnboardingCopy.ts";

const DAY_MS = 86_400_000;

/** Local time of day each trigger window's reminder fires. */
export const TRIGGER_REMINDER_TIMES: Readonly<Record<TriggerWindow, { hour: number; minute: number }>> = {
  waking_up: { hour: 7, minute: 30 },
  with_coffee: { hour: 9, minute: 0 },
  work_breaks: { hour: 13, minute: 0 },
  stress: { hour: 16, minute: 0 },
  before_bed: { hour: 21, minute: 30 },
};

/** Fires 24 hours before a trial of `trialDays` ends. Null when the trial is too short to warn about. */
export function trialReminderAtMs(purchasedAtMs: number, trialDays: number): number | null {
  if (trialDays < 2) return null;
  return purchasedAtMs + (trialDays - 1) * DAY_MS;
}

export function isTriggerWindow(value: string): value is TriggerWindow {
  return Object.hasOwn(TRIGGER_REMINDER_TIMES, value);
}
