import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { currentTaperWeek, localDayKey } from "../../shell/AppLogic.ts";
import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { TaperCopy } from "../../core/copy/TaperCopy.ts";
import { currencyDefaults } from "../../core/math/CurrencyDefaults.ts";
import { calculateAvoidedUnitsSavings, generateTaperPlan } from "../../core/math/TaperPlanner.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { ChoiceRow, LinkButton, PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Stepper } from "../../core/ui/Controls.tsx";
import { Card, Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { ReclaimReceiptModal } from "../ledger/ReclaimReceiptModal.tsx";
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

  const perUseStep = Math.max(0.25, currencyDefaults(env.currencyCode).weeklySpendStep / 20);
  const [baseline, setBaseline] = useState(10);
  const [costPerUnit, setCostPerUnit] = useState(perUseStep * 2);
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

  if (profile.forkType === "reels") {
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
        taper: { baselineDailyUnits: baseline, targetQuitWeeks: weeks, costPerUnit, startedAtMs: Date.now() },
      });
      await app.saveProfile({ ...profile, baselineDailyUnits: baseline, targetQuitWeeks: weeks });
    };
    return (
      <ScrollView contentContainerStyle={styles.body} testID="taper-tab">
        {header}
        <Txt variant="title">{TaperCopy.setupTitle}</Txt>
        <Txt color="textSecondary">{TaperCopy.setupSubhead}</Txt>
        <Txt variant="bodyBold">{TaperCopy.baselineLabel}</Txt>
        <Stepper testID="taper-baseline" value={baseline} step={1} min={1} max={60} onChange={setBaseline} formatValue={(v) => `${v}`} />
        <Txt variant="bodyBold">{TaperCopy.costLabel}</Txt>
        <Stepper
          testID="taper-cost"
          value={costPerUnit}
          step={perUseStep}
          min={perUseStep}
          max={perUseStep * 200}
          onChange={setCostPerUnit}
          formatValue={money}
        />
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
  const dayKey = localDayKey(now, env.utcOffsetMinutes);
  const used = snapshot.taperLogs.find((l) => l.dayKey === dayKey)?.unitsUsed ?? 0;
  const setUsed = (unitsUsed: number) => void app.setTaperLog({ dayKey, unitsUsed: Math.max(0, unitsUsed) });

  const swap = async (title: string, minutes: number) => {
    setCravingOpen(false);
    const event = await app.logReclaim("habit_swap", title, minutes);
    if (event !== null) setReceipt(event);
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
        <Txt color="accentReclaimed" testID="taper-avoided">
          {TaperCopy.avoidedLine(money(calculateAvoidedUnitsSavings(taper.baselineDailyUnits, used, taper.costPerUnit)))}
        </Txt>
        <SecondaryButton testID="taper-log" label={TaperCopy.logUnitCta} onPress={() => setUsed(used + 1)} />
        {used > 0 ? <LinkButton testID="taper-undo" label={TaperCopy.undoCta} onPress={() => setUsed(used - 1)} /> : null}
        <PrimaryButton testID="taper-craving" label={TaperCopy.cravingCta} tone="accentReclaimed" onPress={() => setCravingOpen(true)} />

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
              onPress={() => void swap(habit.title, habit.minutes)}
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
