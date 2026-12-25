import { useState } from "react";
import { View } from "react-native";

import { LedgerCopy, LedgerHomeCopy } from "../../../core/copy/LedgerCopy.ts";
import { OnboardingCopy, OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { createReclaimEvent } from "../../../core/math/LedgerCalculator.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { BreathingRing } from "../../../core/ui/BreathingRing.tsx";
import { PrimaryButton } from "../../../core/ui/Buttons.tsx";
import { HoldButton } from "../../../core/ui/Controls.tsx";
import { haptic } from "../../../core/ui/haptics.ts";
import { Entrance } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

const HOLD_MS = 10_000;

/**
 * The real "aha": hold for ten seconds and a genuine ReclaimEvent is created
 * from the user's own numbers. It is saved with the profile at the paywall.
 */
export function S22({ profile, money, firstEvent, setFirstEvent, next }: StepProps) {
  const [fraction, setFraction] = useState(0);

  const stamp = () => {
    const now = Date.now();
    haptic.heavy();
    setFirstEvent(
      createReclaimEvent({
        id: `first-${now.toString(36)}`,
        timestampMs: now,
        eventType: "urge_beat",
        habitTitle: LedgerHomeCopy.urgeHabitTitle,
        minutesReclaimed: 1,
        profile,
        cashAlreadyCreditedToday: 0,
        unitsUsedToday: 0,
      }),
    );
  };

  if (firstEvent !== null) {
    return (
      <StepScaffold
        step="S22"
        footer={<PrimaryButton testID="step-continue" label={OnboardingDetailCopy.s22Continue} onPress={next} />}
      >
        <Entrance role="celebration" style={{ gap: Spacing.md, alignItems: "center", marginTop: Spacing.xl }}>
          <Txt variant="heroMetric" color="accentReclaimed" testID="s22-saved">
            {LedgerCopy.savedBadge(money(firstEvent.cashSaved))}
          </Txt>
          <Txt center testID="s22-receipt">
            {LedgerCopy.savedAgainstBurnedLine(
              money(firstEvent.againstAnnualBurnSnapshot),
              firstEvent.againstViceLabelSnapshot,
            )}
          </Txt>
          <Txt variant="caption" color="textSecondary">
            {LedgerCopy.reclaimedMinutesBadge(firstEvent.minutesReclaimed)}
          </Txt>
        </Entrance>
      </StepScaffold>
    );
  }

  return (
    <StepScaffold
      step="S22"
      footer={
        <HoldButton
          testID="s22-hold"
          label={OnboardingCopy.S22.cta}
          holdMs={HOLD_MS}
          onProgress={setFraction}
          onComplete={stamp}
        />
      }
    >
      <View style={{ marginTop: Spacing.lg }}>
        <BreathingRing level={fraction}>
          <Txt variant="heroMetric">
            {OnboardingDetailCopy.s22HoldProgress(Math.ceil(((1 - fraction) * HOLD_MS) / 1000))}
          </Txt>
        </BreathingRing>
      </View>
    </StepScaffold>
  );
}
