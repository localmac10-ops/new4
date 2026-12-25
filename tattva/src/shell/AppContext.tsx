import { getLocales } from "expo-localization";
import * as StoreReview from "expo-store-review";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";

import { LedgerHomeCopy } from "../core/copy/LedgerCopy.ts";
import { ShieldCopy, ShieldTabCopy } from "../core/copy/ShieldCopy.ts";
import {
  calculateAnnualCashBurn,
  calculateLedgerSummary,
  createReclaimEvent,
  formatCurrency,
  localDayKey,
  startOfLocalDayMs,
  sumCashSavedBetween,
} from "../core/math/LedgerCalculator.ts";
import type { BurnProfile, LedgerClock, LedgerSummary, ReclaimEvent, ReclaimEventType } from "../core/math/types.ts";
import { createAnalyticsTracker, type AnalyticsTracker } from "../services/analytics/MixpanelTracker.ts";
import { createStorePricingPort } from "../services/commerce/createStorePricingPort.ts";
import {
  FALLBACK_CATALOG,
  type ProductCatalog,
  type PurchaseOutcome,
  type PlanSkuKey,
  type StorePricingPort,
} from "../services/commerce/StorePricingPort.ts";
import {
  getShieldStatus,
  SHIELD_UNAVAILABLE_STATUS,
  ShieldBridge,
  type ShieldStatus,
} from "../services/native-bridge/ShieldBridge.ts";
import { WidgetBridge } from "../services/native-bridge/WidgetBridge.ts";
import { cancelAllReminders, scheduleTrialEndingReminder } from "../services/notifications/Reminders.ts";
import type { CloudBackupPort } from "../services/storage/CloudBackupPort.ts";
import { CloudKitSync } from "../services/storage/CloudKitSync.ts";
import { DriveAppDataSync } from "../services/storage/DriveAppDataSync.ts";
import { openStore } from "../services/storage/openStore";
import {
  EMPTY_SNAPSHOT,
  type AppSettings,
  type AppSnapshot,
  type HabitReplacement,
  type RunningSwap,
  type TaperLogEntry,
  type TattvaStore,
} from "../services/storage/StoreTypes.ts";
import { accessMode, shouldPromptRating, swapFromWidgetTaps, swapMsLeft, type AccessMode } from "./AppLogic.ts";

export interface AppEnvironment {
  readonly locale: string;
  readonly currencyCode: string;
  readonly platform: typeof Platform.OS;
  readonly utcOffsetMinutes: number;
}

export interface AppContextValue {
  readonly env: AppEnvironment;
  readonly snapshot: AppSnapshot;
  readonly clock: LedgerClock;
  /** The one set of savings figures every surface shows. Null until there is a profile. */
  readonly summary: LedgerSummary | null;
  readonly entitled: boolean;
  readonly mode: AccessMode;
  readonly catalog: ProductCatalog;
  readonly shieldStatus: ShieldStatus;
  readonly commerce: StorePricingPort;
  readonly analytics: AnalyticsTracker;
  readonly cloud: CloudBackupPort;
  /** Formats an amount in the profile's currency and the device locale. */
  money(amount: number): string;
  saveOnboardingDraft(profile: BurnProfile, habits: readonly HabitReplacement[], settings: AppSettings, firstEvent: ReclaimEvent | null): Promise<void>;
  completeOnboarding(): Promise<void>;
  /** Logs a ReclaimEvent. Resolves null when there is no profile. */
  logReclaim(eventType: ReclaimEventType, habitTitle: string, minutes: number, timestampMs?: number): Promise<ReclaimEvent | null>;
  /** Starts a swap and logs nothing. Ignored while another one is running. */
  startSwap(swap: RunningSwap): Promise<void>;
  /** Logs the running swap, timed now. Resolves null until the habit's full minutes have passed. */
  confirmSwap(): Promise<ReclaimEvent | null>;
  /** Drops the running swap without logging it. */
  cancelSwap(): Promise<void>;
  updateSettings(patch: Partial<AppSettings>): Promise<void>;
  saveProfile(profile: BurnProfile): Promise<void>;
  replaceHabits(habits: readonly HabitReplacement[]): Promise<void>;
  setTaperLog(entry: TaperLogEntry): Promise<void>;
  removeTaperLog(dayKey: string): Promise<void>;
  importSnapshot(snapshot: AppSnapshot): Promise<void>;
  eraseEverything(): Promise<void>;
  purchase(sku: PlanSkuKey): Promise<PurchaseOutcome>;
  /** Buys back one missed day of the streak. Never changes the entitlement. */
  restoreStreak(missedDay: string): Promise<PurchaseOutcome>;
  restorePurchases(): Promise<boolean>;
  /** Re-reads the entitlement from the store without showing any store UI. */
  refreshEntitlement(): Promise<boolean>;
  refreshShieldStatus(): Promise<ShieldStatus>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (value === null) throw new Error("useApp must be used inside AppProvider");
  return value;
}

function readEnvironment(): AppEnvironment {
  const device = getLocales()[0];
  return {
    locale: device?.languageTag ?? "en-US",
    currencyCode: device?.currencyCode ?? "USD",
    platform: Platform.OS,
    utcOffsetMinutes: -new Date().getTimezoneOffset(),
  };
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface Loaded {
  readonly store: TattvaStore;
  readonly commerce: StorePricingPort;
  readonly analytics: AnalyticsTracker;
}

interface AppProviderProps {
  readonly children: ReactNode;
  readonly renderLoading: () => ReactNode;
  readonly renderLoadError: (retry: () => void) => ReactNode;
}

export function AppProvider({ children, renderLoading, renderLoadError }: AppProviderProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<AppSnapshot>(EMPTY_SNAPSHOT);
  const [entitled, setEntitled] = useState(false);
  const [catalog, setCatalog] = useState<ProductCatalog>(FALLBACK_CATALOG);
  const [shieldStatus, setShieldStatus] = useState<ShieldStatus>(SHIELD_UNAVAILABLE_STATUS);
  const deviceEnv = useMemo(readEnvironment, []);

  // The latest snapshot for callbacks that run after awaits.
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  useEffect(() => {
    let cancelled = false;
    setLoadFailed(false);
    (async () => {
      const store = await openStore();
      const initial = await store.load();
      const commerce = createStorePricingPort(initial.settings.hasEverBeenEntitled);
      const analytics = createAnalyticsTracker();
      const isEntitled = await commerce.isEntitled().catch(() => false);
      let settings = initial.settings;
      if (isEntitled && !settings.hasEverBeenEntitled) {
        settings = { ...settings, hasEverBeenEntitled: true };
        await store.saveSettings(settings);
      }
      if (cancelled) return;
      setSnapshot({ ...initial, settings });
      setEntitled(isEntitled);
      setLoaded({ store, commerce, analytics });
      void commerce.getProducts().then((products) => {
        if (!cancelled) setCatalog(products);
      });
      void getShieldStatus().then((status) => {
        if (!cancelled) setShieldStatus(status);
      }).catch(() => undefined);
    })().catch(() => {
      // Fail closed: never fall back to an unencrypted store.
      if (!cancelled) setLoadFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const env: AppEnvironment = useMemo(
    () => ({ ...deviceEnv, currencyCode: snapshot.profile?.currencyCode ?? deviceEnv.currencyCode }),
    [deviceEnv, snapshot.profile?.currencyCode],
  );

  const money = useCallback(
    (amount: number) => formatCurrency(amount, env.currencyCode, env.locale),
    [env.currencyCode, env.locale],
  );

  const refreshShieldStatus = useCallback(async () => {
    const status = await getShieldStatus().catch(() => SHIELD_UNAVAILABLE_STATUS);
    setShieldStatus(status);
    return status;
  }, []);

  const store = loaded?.store ?? null;

  const logReclaim = useCallback<AppContextValue["logReclaim"]>(
    async (eventType, habitTitle, minutes, timestampMs = Date.now()) => {
      const current = snapshotRef.current;
      if (store === null || current.profile === null) return null;
      const dayKey = localDayKey(timestampMs, deviceEnv.utcOffsetMinutes);
      const dayStart = startOfLocalDayMs(timestampMs, deviceEnv.utcOffsetMinutes);
      const event = createReclaimEvent({
        id: newId(),
        timestampMs,
        eventType,
        habitTitle,
        minutesReclaimed: minutes,
        profile: current.profile,
        cashAlreadyCreditedToday: sumCashSavedBetween(current.events, dayStart, dayStart + 86_400_000),
        unitsUsedToday: current.taperLogs.find((l) => l.dayKey === dayKey)?.unitsUsed ?? 0,
      });
      await store.appendEvent(event);
      const events = [...current.events, event];
      let settings = current.settings;
      if (shouldPromptRating(events.length, settings.ratingPromptShown)) {
        settings = { ...settings, ratingPromptShown: true };
        await store.saveSettings(settings);
        if (Platform.OS !== "web" && (await StoreReview.isAvailableAsync().catch(() => false))) {
          void StoreReview.requestReview().catch(() => undefined);
        }
      }
      snapshotRef.current = { ...current, events, settings };
      setSnapshot(snapshotRef.current);
      loaded?.analytics.track({ name: "reclaim_logged", eventType, dailyCapHit: event.dailyCapHit });
      return event;
    },
    [store, loaded, deviceEnv.utcOffsetMinutes],
  );

  const startSwap = useCallback<AppContextValue["startSwap"]>(
    async (swap) => {
      const current = snapshotRef.current;
      if (store === null || current.profile === null || current.settings.runningSwap !== null) return;
      const settings = { ...current.settings, runningSwap: swap };
      await store.saveSettings(settings);
      snapshotRef.current = { ...current, settings };
      setSnapshot(snapshotRef.current);
    },
    [store],
  );
  // Stops a second tap on the confirm button from logging the same swap again.
  const confirmingSwap = useRef(false);

  // Keep the native surfaces (block screen, widget) in step with the Ledger.
  const profile = snapshot.profile;
  const firstHabit = snapshot.habits[0];
  const [todayKey, setTodayKey] = useState(() => localDayKey(Date.now(), deviceEnv.utcOffsetMinutes));
  useEffect(() => {
    // The day also changes while the app is open or waiting in the background. Use must land on the right one.
    const update = () => setTodayKey(localDayKey(Date.now(), deviceEnv.utcOffsetMinutes));
    const now = Date.now();
    const timer = setTimeout(update, startOfLocalDayMs(now, deviceEnv.utcOffsetMinutes) + 86_400_000 - now + 100);
    const subscription = AppState.addEventListener("change", update);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [todayKey, deviceEnv.utcOffsetMinutes]);
  const startedAtMs = snapshot.settings.onboardingCompletedAtMs;
  const clock = useMemo<LedgerClock>(
    () => ({
      startDayKey: startedAtMs === null ? todayKey : localDayKey(startedAtMs, deviceEnv.utcOffsetMinutes),
      todayKey,
      utcOffsetMinutes: deviceEnv.utcOffsetMinutes,
    }),
    [startedAtMs, todayKey, deviceEnv.utcOffsetMinutes],
  );
  const summary = useMemo(
    () => (profile === null ? null : calculateLedgerSummary(profile, snapshot.events, snapshot.taperLogs, clock)),
    [profile, snapshot.events, snapshot.taperLogs, clock],
  );
  const totalSaved = summary?.totalCashSaved ?? 0;
  const todaySaved = summary?.cashSavedToday ?? 0;
  const mode = accessMode(entitled, snapshot.settings, snapshot.profile !== null);
  // The widget offers a start only when one can happen: an active plan and no swap already running.
  const widgetCanStart = mode === "active" && snapshot.settings.runningSwap === null;
  useEffect(() => {
    if (profile === null) return;
    void ShieldBridge?.setOverlayContext({
      title: ShieldCopy.iosShieldOverlayTitle,
      body: ShieldCopy.iosShieldOverlayBody(money(calculateAnnualCashBurn(profile))),
      primaryButton: ShieldTabCopy.overlayPrimaryButton,
    }).catch(() => undefined);
    void WidgetBridge?.syncState({
      wordmark: "Taत्त्व",
      totalSavedLabel: money(totalSaved),
      todaySavedLabel: money(todaySaved),
      quickLogHabitId: widgetCanStart ? (firstHabit?.id ?? null) : null,
      quickLogHabitTitle: firstHabit?.title ?? null,
      quickLogButtonLabel: LedgerHomeCopy.habitSwapCta,
    }).catch(() => undefined);
  }, [profile, firstHabit?.id, firstHabit?.title, widgetCanStart, totalSaved, todaySaved, money]);

  // Taps on the Lock Screen widget are recorded natively; a tap starts the swap, timed from the tap.
  const drainWidgetLogs = useCallback(async () => {
    if (WidgetBridge === null) return;
    const pending = await WidgetBridge.drainPendingLogs();
    const swap = swapFromWidgetTaps(pending, snapshotRef.current.habits);
    if (swap !== null) await startSwap(swap);
  }, [startSwap]);

  useEffect(() => {
    if (loaded === null) return;
    const onActive = () => {
      void refreshShieldStatus();
      void loaded.commerce.isEntitled().then(setEntitled).catch(() => undefined);
      if (mode === "active") void drainWidgetLogs().catch(() => undefined);
    };
    onActive();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") onActive();
    });
    return () => subscription.remove();
  }, [loaded, mode, refreshShieldStatus, drainWidgetLogs]);

  const value = useMemo<AppContextValue | null>(() => {
    if (loaded === null) return null;
    const { store: db, commerce, analytics } = loaded;

    const commit = (next: AppSnapshot) => {
      snapshotRef.current = next;
      setSnapshot(next);
    };
    const markEntitled = async () => {
      setEntitled(true);
      const current = snapshotRef.current;
      if (!current.settings.hasEverBeenEntitled) {
        const settings = { ...current.settings, hasEverBeenEntitled: true };
        await db.saveSettings(settings);
        commit({ ...current, settings });
      }
    };

    const updateSettings: AppContextValue["updateSettings"] = async (patch) => {
      const current = snapshotRef.current;
      const settings = { ...current.settings, ...patch };
      await db.saveSettings(settings);
      commit({ ...current, settings });
    };

    return {
      env,
      snapshot,
      clock,
      summary,
      entitled,
      mode,
      catalog,
      shieldStatus,
      commerce,
      analytics,
      cloud: Platform.OS === "android" ? DriveAppDataSync : CloudKitSync,
      money,
      logReclaim,
      startSwap,
      refreshShieldStatus,

      async confirmSwap() {
        const swap = snapshotRef.current.settings.runningSwap;
        if (swap === null || swapMsLeft(swap, Date.now()) > 0 || confirmingSwap.current) return null;
        confirmingSwap.current = true;
        try {
          // Log before clearing: if the write fails, the swap is still there to confirm.
          const event = await logReclaim(swap.eventType, swap.habitTitle, swap.minutes);
          if (event !== null) await updateSettings({ runningSwap: null });
          return event;
        } finally {
          confirmingSwap.current = false;
        }
      },

      cancelSwap: () => updateSettings({ runningSwap: null }),

      async saveOnboardingDraft(profile, habits, settings, firstEvent) {
        await db.saveProfile(profile);
        await db.replaceHabits(habits);
        await db.saveSettings(settings);
        const events = snapshotRef.current.events;
        if (firstEvent !== null && !events.some((e) => e.id === firstEvent.id)) {
          await db.appendEvent(firstEvent);
          commit({ ...snapshotRef.current, profile, habits, settings, events: [...events, firstEvent] });
        } else {
          commit({ ...snapshotRef.current, profile, habits, settings });
        }
      },

      async completeOnboarding() {
        const current = snapshotRef.current;
        const settings = { ...current.settings, onboardingCompletedAtMs: Date.now() };
        await db.saveSettings(settings);
        if (settings.shieldEnabled) {
          // A missing permission rejects here; the Shield banner then offers the repair.
          await ShieldBridge?.setBlockingEnabled(true).catch(() => undefined);
          await refreshShieldStatus();
        }
        commit({ ...current, settings });
        analytics.track({ name: "onboarding_completed" });
      },

      updateSettings,

      async saveProfile(profile) {
        await db.saveProfile(profile);
        commit({ ...snapshotRef.current, profile });
      },

      async replaceHabits(habits) {
        await db.replaceHabits(habits);
        commit({ ...snapshotRef.current, habits });
      },

      async setTaperLog(entry) {
        await db.setTaperLog(entry);
        const current = snapshotRef.current;
        commit({
          ...current,
          taperLogs: [...current.taperLogs.filter((l) => l.dayKey !== entry.dayKey), entry],
        });
      },

      async removeTaperLog(dayKey) {
        await db.removeTaperLog(dayKey);
        const current = snapshotRef.current;
        commit({ ...current, taperLogs: current.taperLogs.filter((l) => l.dayKey !== dayKey) });
      },

      async importSnapshot(next) {
        await db.replaceAll(next);
        commit(await db.load());
      },

      async eraseEverything() {
        await ShieldBridge?.setBlockingEnabled(false).catch(() => undefined);
        await cancelAllReminders().catch(() => undefined);
        const cloud = Platform.OS === "android" ? DriveAppDataSync : CloudKitSync;
        if (await cloud.isAvailable().catch(() => false)) await cloud.remove();
        await db.eraseAll();
        analytics.track({ name: "erase_all_data" });
        commit(await db.load());
      },

      async purchase(sku) {
        const outcome = await commerce.purchase(sku);
        analytics.track({ name: "purchase_result", sku, outcome: outcome.type });
        if (outcome.type === "purchased") {
          await markEntitled();
          await scheduleTrialEndingReminder(Date.now(), catalog[sku].trialDays).catch(() => undefined);
        }
        return outcome;
      },

      async restoreStreak(missedDay) {
        const outcome = await commerce.purchase("streakRestore");
        analytics.track({ name: "purchase_result", sku: "streakRestore", outcome: outcome.type });
        // Nothing listens for a pending payment to clear later, so honour it now rather than charge for nothing.
        if (outcome.type === "purchased" || outcome.type === "pending") {
          const current = snapshotRef.current;
          const settings = { ...current.settings, restoredDays: [...current.settings.restoredDays, missedDay] };
          await db.saveSettings(settings);
          commit({ ...current, settings });
        }
        return outcome;
      },

      async restorePurchases() {
        const restored = await commerce.restore().catch(() => false);
        if (restored) await markEntitled();
        return restored;
      },

      async refreshEntitlement() {
        const active = await commerce.isEntitled().catch(() => false);
        if (active) await markEntitled();
        else setEntitled(false);
        return active;
      },
    };
  }, [loaded, env, snapshot, clock, summary, entitled, mode, catalog, shieldStatus, money, logReclaim, startSwap, refreshShieldStatus]);

  if (loadFailed) return <>{renderLoadError(() => setAttempt((n) => n + 1))}</>;
  if (value === null) return <>{renderLoading()}</>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
