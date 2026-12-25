import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { currentTaperWeek } from "../../shell/AppLogic.ts";
import { LedgerHomeCopy, ProductCopy, UseCopy } from "../../core/copy/LedgerCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { TaperCopy } from "../../core/copy/TaperCopy.ts";
import { calculateSwapCash, MAX_DAILY_USES, usualDailyUses } from "../../core/math/LedgerCalculator.ts";
import { generateTaperPlan } from "../../core/math/TaperPlanner.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { ChoiceRow, PrimaryButton } from "../../core/ui/Buttons.tsx";
import { Stepper } from "../../core/ui/Controls.tsx";
import { Card, Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { ReclaimReceiptModal } from "../ledger/ReclaimReceiptModal.tsx";
import { RunningSwapCard } from "../ledger/RunningSwapCard.tsx";
import { UseToday } from "../ledger/UseToday.tsx";
import { useGate } from "../paywall/PaywallGate.tsx";
import { DailyAllowanceRing } from "./DailyAllowanceRing.tsx";

const WEEK_OPTIONS = [4, 8, 12] as const;
type QuitWeeks = (typeof WEEK_OPTIONS)[number];

export function TaperTabScreen() {
  const app = useApp();
  const gate = useGate();
  const { snapshot, money, env } = app;
  const profile = snapshot.profile;
  const taper = snapshot.settings.taper;

  const [baseline, setBaseline] = useState(profile === null ? 0 : usualDailyUses(profile));
  const [weeks, setWeeks] = useState<QuitWeeks>(8);
  const [cravingOpen, setCravingOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReclaimEvent | null>(null);

  if (profile === null) return null;

  const header = <Txt variant="headline">{TaperCopy.tabTitle}</Txt>;
  const disclaimer = (
    <Txt variant="caption" color="textMuted">
      {TaperCopy.disclaimer}
    </Txt>
  );

  if (profile.nicotineProduct === null) {
    return (
      <ScrollView contentContainerStyle={styles.body} testID="taper-tab">
        {header}
        <Txt color="textSecondary">{TaperCopy.reelsOnlyNote}</Txt>
      </ScrollView>
    );
  }

  if (!app.entitled) {
    return (
      <ScrollView contentContainerStyle={styles.body} testID="taper-tab">
        {header}
        <Card>
          <Txt variant="title">{TaperCopy.lockedTitle}</Txt>
          <Txt color="textSecondary">{TaperCopy.lockedBody}</Txt>
          <PrimaryButton label={PaywallCopy.lapsedCta} onPress={() => gate.allow("taperPlanUnlock")} />
        </Card>
        {disclaimer}
      </ScrollView>
    );
  }

  if (taper === null) {
    const start = async () => {
      await app.updateSettings({
        taper: { baselineDailyUnits: baseline, targetQuitWeeks: weeks, startedAtMs: Date.now() },
      });
      await app.saveProfile({ ...profile, baselineDailyUnits: baseline, targetQuitWeeks: weeks });
    };
    return (
      <ScrollView contentContainerStyle={styles.body} testID="taper-tab">
        {header}
        <Txt variant="title">{TaperCopy.setupTitle}</Txt>
        <Txt color="textSecondary">{TaperCopy.setupSubhead}</Txt>
        <Txt variant="bodyBold">{UseCopy.dailyQuestion(ProductCopy[profile.nicotineProduct].plural)}</Txt>
        <Stepper testID="taper-baseline" value={baseline} step={1} min={1} max={MAX_DAILY_USES} onChange={setBaseline} formatValue={(v) => `${v}`} />
        <Txt variant="caption" color="textSecondary" testID="taper-cost">
          {TaperCopy.baselineNote(money(calculateSwapCash({ ...profile, baselineDailyUnits: baseline }, 0)))}
        </Txt>
        <Txt variant="bodyBold">{TaperCopy.weeksLabel}</Txt>
        <View style={styles.stack}>
          {WEEK_OPTIONS.map((option) => (
            <ChoiceRow
              key={option}
              testID={`taper-weeks-${option}`}
              label={TaperCopy.weeksOption(option)}
              selected={weeks === option}
              onPress={() => setWeeks(option)}
            />
          ))}
        </View>
        <PrimaryButton testID="taper-start" label={TaperCopy.startCta} onPress={() => void start()} />
        {disclaimer}
      </ScrollView>
    );
  }

  const now = Date.now();
  const plan = generateTaperPlan(taper.baselineDailyUnits, taper.targetQuitWeeks);
  const week = currentTaperWeek(taper.startedAtMs, now, plan.weeks.length);
  const allowance = week === "finished" ? 0 : (plan.weeks[week - 1]?.dailyAllowance ?? 0);
  const used = snapshot.taperLogs.find((l) => l.dayKey === app.clock.todayKey)?.unitsUsed ?? 0;

  const { runningSwap } = snapshot.settings;
  const swap = (title: string, minutes: number) => {
    setCravingOpen(false);
    void app.startSwap({ habitTitle: title, minutes, eventType: "habit_swap", startedAtMs: Date.now() });
  };

  return (
    <View style={styles.root} testID="taper-tab">
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {header}
        <Txt variant="title" color="accentTattva" testID="taper-week">
          {week === "finished" ? TaperCopy.finishedLine : TaperCopy.weekLine(week, plan.weeks.length)}
        </Txt>
        <DailyAllowanceRing used={used} allowance={allowance} />
        {used > allowance ? <Txt color="accentBurned">{TaperCopy.overLine(used - allowance)}</Txt> : null}
        <UseToday />
        {runningSwap === null ? (
          <PrimaryButton testID="taper-craving" label={TaperCopy.cravingCta} tone="accentReclaimed" onPress={() => setCravingOpen(true)} />
        ) : (
          <RunningSwapCard swap={runningSwap} onLogged={setReceipt} />
        )}

        <Txt variant="title">{TaperCopy.planHeader}</Txt>
        {plan.weeks.map((w) => (
          <Txt key={w.weekNumber} color={w.weekNumber === week ? "accentTattva" : "textSecondary"}>
            {TaperCopy.planRow(w.weekNumber, w.dailyAllowance)}
          </Txt>
        ))}
        {disclaimer}
      </ScrollView>

      {/* CravingSwapSheet: pick a replacement habit instead of using. */}
      <Sheet visible={cravingOpen} onRequestClose={() => setCravingOpen(false)} testID="craving-sheet">
        <Txt variant="title">{TaperCopy.cravingSheetTitle}</Txt>
        <View style={styles.stack}>
          {snapshot.habits.map((habit) => (
            <ChoiceRow
              key={habit.id}
              testID={`craving-${habit.id}`}
              label={habit.title}
              detail={LedgerHomeCopy.habitMinutes(habit.minutes)}
              selected={false}
              onPress={() => swap(habit.title, habit.minutes)}
            />
          ))}
        </View>
      </Sheet>
      <ReclaimReceiptModal
        event={receipt}
        currencyCode={env.currencyCode}
        locale={env.locale}
        onClose={() => setReceipt(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: Spacing.xxl, gap: Spacing.lg },
  stack: { gap: Spacing.md },
});
