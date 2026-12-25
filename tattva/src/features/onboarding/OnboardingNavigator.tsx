import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { BackHandler, Pressable, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { HabitCatalog } from "../../core/copy/HabitCatalog.ts";
import { OnboardingDetailCopy, type OnboardingStepId } from "../../core/copy/OnboardingCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { ProgressBar } from "../../core/ui/Controls.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { UrgeHelpLink } from "../ledger/UrgeHelpLink.tsx";
import type { PlanSkuKey } from "../../services/commerce/StorePricingPort.ts";
import { ShieldBridge } from "../../services/native-bridge/ShieldBridge.ts";
import {
  buildBurnProfile,
  FIRST_STEP,
  initialAnswers,
  nextStep,
  paywallExitStep,
  previousStep,
  progressFraction,
  type OnboardingAnswers,
} from "./OnboardingStep.ts";
import type { PaywallController, StepProps } from "./StepProps.ts";
import { S01 } from "./steps/S01.tsx";
import { S02 } from "./steps/S02.tsx";
import { S03 } from "./steps/S03.tsx";
import { S04 } from "./steps/S04.tsx";
import { S05 } from "./steps/S05.tsx";
import { S06 } from "./steps/S06.tsx";
import { S07 } from "./steps/S07.tsx";
import { S08 } from "./steps/S08.tsx";
import { S09 } from "./steps/S09.tsx";
import { S10 } from "./steps/S10.tsx";
import { S11 } from "./steps/S11.tsx";
import { S12 } from "./steps/S12.tsx";
import { S13 } from "./steps/S13.tsx";
import { S14 } from "./steps/S14.tsx";
import { S15 } from "./steps/S15.tsx";
import { S16 } from "./steps/S16.tsx";
import { S17 } from "./steps/S17.tsx";
import { S18 } from "./steps/S18.tsx";
import { S19 } from "./steps/S19.tsx";
import { S20 } from "./steps/S20.tsx";
import { S21 } from "./steps/S21.tsx";
import { S22 } from "./steps/S22.tsx";
import { S23 } from "./steps/S23.tsx";
import { S24 } from "./steps/S24.tsx";
import { S25 } from "./steps/S25.tsx";
import { S26 } from "./steps/S26.tsx";
import { S27 } from "./steps/S27.tsx";
import { S28 } from "./steps/S28.tsx";

/** Exhaustive: adding a step id without a screen is a compile error. */
const STEP_SCREENS: Readonly<Record<OnboardingStepId, ComponentType<StepProps>>> = {
  S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14,
  S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25, S26, S27, S28,
};

const PAYWALL_START: OnboardingStepId = "S25";

export function OnboardingNavigator() {
  const app = useApp();
  const { env, snapshot, analytics } = app;
  // A saved profile means the questions were finished earlier and only the paywall is left.
  const resuming = snapshot.profile !== null;

  const [step, setStep] = useState<OnboardingStepId>(resuming ? PAYWALL_START : FIRST_STEP);
  const [answers, setAnswers] = useState<OnboardingAnswers>(() => initialAnswers(env.currencyCode));
  const [firstEvent, setFirstEvent] = useState<ReclaimEvent | null>(snapshot.events[0] ?? null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const profile = useMemo(
    () => snapshot.profile ?? buildBurnProfile(answers, env.currencyCode, "local"),
    [snapshot.profile, answers, env.currencyCode],
  );

  useEffect(() => {
    analytics.track({ name: "onboarding_step_viewed", step });
  }, [analytics, step]);

  const patch = useCallback((change: Partial<OnboardingAnswers>) => {
    setAnswers((current) => ({ ...current, ...change }));
  }, []);

  const finish = useCallback(async () => {
    await app.completeOnboarding();
  }, [app]);

  /** Persist the answers the moment the paywall is reached, so closing the app there loses nothing. */
  const enterPaywall = useCallback(async () => {
    const habits = HabitCatalog.filter((h) => answers.habitIds.includes(h.id));
    await app.saveOnboardingDraft(
      profile,
      habits,
      {
        ...snapshot.settings,
        // Only claim blocking is on where a native Shield exists to do it.
        shieldEnabled: answers.shieldChoice === "agreed" && ShieldBridge !== null,
        feedRules: answers.feedRules,
        triggerWindows: answers.triggerWindows,
      },
      firstEvent,
    );
    // A remotely configured Superwall paywall may replace the hardcoded screens.
    const presented = await app.commerce.presentRemotePaywall("onboardingComplete").catch(() => false);
    if (presented && (await app.refreshEntitlement())) await finish();
  }, [answers, app, finish, firstEvent, profile, snapshot.settings]);

  const next = useCallback(() => {
    const target = nextStep(step, answers.forkType);
    if (target === "complete") return;
    if (target === PAYWALL_START && !resuming) void enterPaywall().catch(() => undefined);
    setStep(target);
  }, [answers.forkType, enterPaywall, resuming, step]);

  const togglePaywallExit = useCallback(() => {
    const target = paywallExitStep(step);
    if (target === null) return;
    if (target === "S28") void app.commerce.presentRemotePaywall("paywallAbandon").catch(() => false);
    setMessage(null);
    setStep(target);
  }, [app.commerce, step]);

  const back = previousStep(step, answers.forkType);
  const goBack = useCallback(() => {
    if (back !== null) setStep(back);
  }, [back]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step === "S27" || step === "S28") togglePaywallExit();
      else goBack();
      // Onboarding never exits the app from the back button.
      return true;
    });
    return () => subscription.remove();
  }, [goBack, step, togglePaywallExit]);

  const paywall: PaywallController = useMemo(() => {
    const run = async (work: () => Promise<string | null>) => {
      setBusy(true);
      setMessage(null);
      try {
        setMessage(await work());
      } catch {
        setMessage(PaywallCopy.purchaseFailed);
      } finally {
        setBusy(false);
      }
    };
    return {
      catalog: app.catalog,
      busy,
      message,
      buy: (sku: PlanSkuKey) =>
        void run(async () => {
          const outcome = await app.purchase(sku);
          switch (outcome.type) {
            case "purchased":
              await finish();
              return null;
            case "pending":
              return PaywallCopy.purchasePending;
            case "failed":
              return PaywallCopy.purchaseFailed;
            case "unavailable":
              return PaywallCopy.purchaseUnavailable;
            case "cancelled":
              return null;
          }
        }),
      restore: () =>
        void run(async () => {
          if (await app.restorePurchases()) {
            await finish();
            return null;
          }
          return PaywallCopy.restoreNothingFound;
        }),
    };
  }, [app, busy, finish, message]);

  const Screen = STEP_SCREENS[step];
  const inPaywall = step >= PAYWALL_START;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        {back !== null && !inPaywall ? (
          <Pressable testID="onboarding-back" accessibilityRole="button" hitSlop={12} onPress={goBack}>
            <Txt color="textSecondary">{OnboardingDetailCopy.back}</Txt>
          </Pressable>
        ) : inPaywall ? (
          <UrgeHelpLink />
        ) : (
          <View />
        )}
        {step === "S27" ? (
          <Pressable testID="paywall-close" accessibilityRole="button" hitSlop={12} onPress={togglePaywallExit}>
            <Txt color="textSecondary">{PaywallCopy.close}</Txt>
          </Pressable>
        ) : null}
      </View>
      {inPaywall ? null : (
        <View style={styles.progress}>
          <ProgressBar fraction={progressFraction(step, answers.forkType)} />
        </View>
      )}
      <Screen
        key={step}
        answers={answers}
        patch={patch}
        next={next}
        profile={profile}
        money={app.money}
        locale={env.locale}
        platform={env.platform}
        analytics={analytics}
        firstEvent={firstEvent}
        setFirstEvent={setFirstEvent}
        paywall={paywall}
        togglePaywallExit={togglePaywallExit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xxl,
  },
  progress: { paddingHorizontal: Spacing.xxl, paddingBottom: Spacing.sm },
});
