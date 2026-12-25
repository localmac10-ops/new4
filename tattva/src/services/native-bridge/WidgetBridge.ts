import { requireOptionalNativeModule } from "expo";

/**
 * Native module `TattvaWidget`. Widgets cannot run JS, so the app pushes a
 * small display state and later drains the taps the widget recorded.
 */
export interface WidgetState {
  readonly wordmark: string;
  readonly totalSavedLabel: string;
  readonly todaySavedLabel: string;
  /** The habit the 1-tap button starts a swap of. Null hides the button. */
  readonly quickLogHabitId: string | null;
  readonly quickLogHabitTitle: string | null;
  readonly quickLogButtonLabel: string;
}

export interface WidgetPendingLog {
  readonly habitId: string;
  readonly timestampMs: number;
}

export interface WidgetNativeModule {
  syncState(state: WidgetState): Promise<void>;
  /** Returns and clears the taps recorded since the last drain. */
  drainPendingLogs(): Promise<readonly WidgetPendingLog[]>;
}

export const WidgetBridge: WidgetNativeModule | null =
  requireOptionalNativeModule<WidgetNativeModule>("TattvaWidget");
