import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { dayNumber, streakDays, streakRestoreOffer, unloggedDays } from "../../shell/AppLogic.ts";
import { LedgerCopy, LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { calculateDailyCashCap, calculateUnspentCash, tracksUse } from "../../core/math/LedgerCalculator.ts";
import type { ReclaimEvent, ReclaimEventType } from "../../core/math/types.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { PrimaryButton } from "../../core/ui/Buttons.tsx";
import { Card } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { useGate } from "../paywall/PaywallGate.tsx";
import { useShareReceipt } from "../vault/ShareReceiptExporter.tsx";
import { BurnedVsSavedCard } from "./BurnedVsSavedCard.tsx";
import { QuitlineLink } from "./QuitlineLink.tsx";
import { ReclaimReceiptModal } from "./ReclaimReceiptModal.tsx";
import { RunningSwapCard } from "./RunningSwapCard.tsx";
import { StreakRestoreCard } from "./StreakRestoreCard.tsx";
import { UrgePanicModal } from "./UrgePanicModal.tsx";
import { UseCheckInCard } from "./UseCheckInCard.tsx";
import { UseToday } from "./UseToday.tsx";

const RECENT_RECEIPTS = 5;

interface LedgerHomeScreenProps {
  /** The user arrived from the Shield block screen, so the next swap counts as a completed Shield swap. */
  readonly shieldSwapPending: boolean;
  readonly onShieldSwapHandled: () => void;
}

export function LedgerHomeScreen({ shieldSwapPending, onShieldSwapHandled }: LedgerHomeScreenProps) {
  const app = useApp();
  const gate = useGate();
  const shareReceipt = useShareReceipt();
  const { snapshot, summary, clock, money, env } = app;
  const [receipt, setReceipt] = useState<ReclaimEvent | null>(null);
  const [urgeOpen, setUrgeOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const profile = snapshot.profile;
  if (profile === null || summary === null) return null;

  const now = Date.now();
  const dailyCap = calculateDailyCashCap(profile);
  // Without a plan the Ledger neither asks about use nor logs it.
  const logsUse = app.mode === "active" && tracksUse(profile);
  const usedToday = snapshot.taperLogs.find((l) => l.dayKey === clock.todayKey)?.unitsUsed ?? 0;
  const savableToday = tracksUse(profile) ? calculateUnspentCash(profile, usedToday) : dailyCap;
  const unanswered = logsUse ? unloggedDays(snapshot.taperLogs, clock.startDayKey, clock.todayKey) : [];
  const startedAt = snapshot.settings.onboardingCompletedAtMs ?? now;
  const { runningSwap } = snapshot.settings;

  const log = async (eventType: ReclaimEventType, title: string, minutes: number) => {
    const event = await app.logReclaim(eventType, title, minutes);
    if (event !== null) setReceipt(event);
  };

  const swap = (title: string, minutes: number) => {
    // A lapsed Ledger stays readable; starting habit swaps needs an active plan.
    if (!gate.allow("lapsedWinback")) return;
    const eventType: ReclaimEventType = shieldSwapPending ? "shield_completed" : "habit_swap";
    onShieldSwapHandled();
    void app.startSwap({ habitTitle: title, minutes, eventType, startedAtMs: Date.now() });
    // The running swap shows at the top. No animation: the card arrives mid-scroll and would stop it short.
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const loggedAt = snapshot.events.map((e) => e.timestampMs);
  const { restoredDays } = snapshot.settings;
  const streak = streakDays(loggedAt, now, env.utcOffsetMinutes, restoredDays);
  const restoreOffer = app.mode === "active" ? streakRestoreOffer(loggedAt, now, env.utcOffsetMinutes, restoredDays) : null;
  const recent = snapshot.events.slice(-RECENT_RECEIPTS).reverse();

  return (
    <View style={styles.root} testID="ledger-home">
      <ScrollView ref={scroll} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <Txt variant="headline">{LedgerHomeCopy.greeting(profile.firstName)}</Txt>
          <Txt variant="caption" color="accentTattva">
            {LedgerHomeCopy.dayStamp(dayNumber(startedAt, now), streak)}
          </Txt>
        </View>

        {/* First on the screen and never behind the paywall: a craving does not wait. */}
        <PrimaryButton testID="urge-open" label={LedgerHomeCopy.urgeCta} tone="accentReclaimed" onPress={() => setUrgeOpen(true)} />
        <QuitlineLink />
        {runningSwap === null ? null : <RunningSwapCard swap={runningSwap} onLogged={setReceipt} />}

        {app.mode === "lapsed" ? (
          <Card style={styles.lapsed}>
            <Txt>{PaywallCopy.lapsedBanner}</Txt>
            <PrimaryButton label={PaywallCopy.lapsedCta} onPress={() => gate.allow("lapsedWinback")} />
          </Card>
        ) : null}

        {restoreOffer === null ? null : <StreakRestoreCard offer={restoreOffer} />}

        <BurnedVsSavedCard
          testID="ledger-card"
          burnedValue={money(summary.annualCashBurn)}
          savedValue={money(summary.totalCashSaved)}
          stamp={LedgerHomeCopy.minutesTotal(summary.totalMinutesReclaimed)}
          footer={LedgerHomeCopy.todayLine(money(summary.cashSavedToday), money(dailyCap))}
        />
        {summary.lifetimeYearsLost > 0 ? (
          <Txt variant="caption" color="textSecondary">
            {LedgerCopy.burnedDebtSummary(money(summary.annualCashBurn), summary.lifetimeYearsLost)}
          </Txt>
        ) : null}
        {savableToday > 0 && summary.cashSavedToday >= savableToday ? (
          <Txt variant="caption" color="textSecondary">
            {LedgerCopy.dailyCapReachedNote}
          </Txt>
        ) : null}

        {unanswered.length > 0 ? <UseCheckInCard key={unanswered.join()} profile={profile} days={unanswered} /> : null}
        {logsUse ? (
          <Card>
            <UseToday />
          </Card>
        ) : null}

        <Txt variant="title">{LedgerHomeCopy.habitsHeader}</Txt>
        {snapshot.habits.map((habit) => (
          <View key={habit.id} style={styles.habit}>
            <View style={styles.habitText}>
              <Txt variant="bodyBold">{habit.title}</Txt>
              <Txt variant="caption" color="textSecondary">
                {LedgerHomeCopy.habitMinutes(habit.minutes)}
              </Txt>
            </View>
            <View style={styles.habitButton}>
              <PrimaryButton
                testID={`swap-${habit.id}`}
                label={LedgerHomeCopy.habitSwapCta}
                tone="accentReclaimed"
                disabled={runningSwap !== null}
                onPress={() => swap(habit.title, habit.minutes)}
              />
            </View>
          </View>
        ))}

        <Txt variant="title">{LedgerHomeCopy.recentHeader}</Txt>
        {recent.length === 0 ? (
          <Txt color="textSecondary">{LedgerHomeCopy.emptyReceipts}</Txt>
        ) : (
          recent.map((event) => (
            <View key={event.id} style={styles.receiptRow}>
              <Txt style={styles.habitText} numberOfLines={1}>
                {event.habitTitle}
              </Txt>
              <Txt variant="receiptMono" color="accentReclaimed">
                {LedgerCopy.savedBadge(money(event.cashSaved))}
              </Txt>
            </View>
          ))
        )}
      </ScrollView>

      <UrgePanicModal
        visible={urgeOpen}
        onCancel={() => setUrgeOpen(false)}
        onComplete={() => {
          setUrgeOpen(false);
          void log("urge_beat", LedgerHomeCopy.urgeHabitTitle, 1);
        }}
      />
      <ReclaimReceiptModal
        event={receipt}
        currencyCode={env.currencyCode}
        locale={env.locale}
        onClose={() => setReceipt(null)}
        {...(shareReceipt.available ? { onShare: () => void shareReceipt.share().catch(() => undefined) } : {})}
      />
      {shareReceipt.canvas}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: Spacing.xxl, gap: Spacing.lg },
  titleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: Spacing.md },
  lapsed: { borderColor: Colors.accentTattva },
  habit: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  habitText: { flex: 1, gap: Spacing.xs },
  habitButton: { minWidth: 104 },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
});
